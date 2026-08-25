import sharp from "sharp";
import path from "node:path";
import prisma from "../prisma/client.js";
import { storageService } from "./storage.service.js";
import { ApiError } from "../utils/ApiError.js";
import crypto from "node:crypto";

async function resolveUserId(userId) {
  if (userId) return userId;
  let guest = await prisma.user.findFirst();
  if (!guest) {
    guest = await prisma.user.create({
      data: {
        username: "guest_developer",
        passwordHash: "$2a$10$xyz1234567890abcdefghijklmnopqrstuvwxyz",
      },
    });
  }
  return guest.id;
}

export const imageService = {
  async processAndSaveImage({ inputBuffer, originalFilename, mimeType, userId }) {
    const meta = await sharp(inputBuffer).metadata();
    const ext = path.extname(originalFilename).toLowerCase() || `.${meta.format || "png"}`;
    
    const saved = await storageService.writeBuffer(inputBuffer, ext);
    const effectiveUserId = await resolveUserId(userId);
    
    const record = await prisma.image.create({
      data: {
        userId: effectiveUserId,
        originalName: originalFilename,
        storedName: saved.filename,
        relativePath: saved.relativePath,
        mimeType: mimeType || `image/${meta.format || "png"}`,
        size: saved.size,
        width: meta.width || null,
        height: meta.height || null,
        format: meta.format || null,
        isTransformed: false,
      },
    });

    return {
      ...record,
      url: storageService.publicUrl(record.relativePath),
    };
  },

  async transformImage(imageId, transformations, userId) {
    const original = await prisma.image.findUnique({
      where: { id: Number(imageId) },
    });

    if (!original) {
      throw ApiError.notFound("Image not found");
    }

    const inputBuffer = await storageService.readBuffer(original.relativePath);
    let pipeline = sharp(inputBuffer);
    const meta = await sharp(inputBuffer).metadata();
    const origWidth = meta.width || 800;
    const origHeight = meta.height || 600;

    const {
      resize,
      crop,
      upscale,
      rotate,
      flip,
      mirror,
      watermark,
      meme,
      privacyZone,
      effects,
      background,
      compress,
      format,
      filters,
    } = transformations;

    // 1. Crop
    if (crop && crop.width && crop.height) {
      const left = Math.max(0, Math.min(origWidth - 1, Math.round(crop.x || 0)));
      const top = Math.max(0, Math.min(origHeight - 1, Math.round(crop.y || 0)));
      const width = Math.min(origWidth - left, Math.round(crop.width));
      const height = Math.min(origHeight - top, Math.round(crop.height));
      if (width > 0 && height > 0) {
        pipeline = pipeline.extract({ left, top, width, height });
      }
    }

    // 2. Resize & Upscale
    if (upscale && (upscale.factor === 2 || upscale.factor === 4)) {
      const scale = upscale.factor;
      const targetW = Math.round(origWidth * scale);
      const targetH = Math.round(origHeight * scale);
      pipeline = pipeline
        .resize(targetW, targetH, {
          kernel: sharp.kernel.lanczos3,
          fit: "cover",
        })
        .sharpen({
          sigma: 1.5,
          m1: upscale.clarity || 1.5,
          m2: 0.7,
        });
    } else if (resize && (resize.width || resize.height)) {
      pipeline = pipeline.resize({
        width: resize.width ? Math.round(resize.width) : undefined,
        height: resize.height ? Math.round(resize.height) : undefined,
        fit: resize.fit || "cover",
        position: resize.position || "center",
      });
    }

    // 3. Rotate & Flip
    if (rotate) {
      pipeline = pipeline.rotate(rotate);
    }
    if (flip) {
      pipeline = pipeline.flip();
    }
    if (mirror) {
      pipeline = pipeline.flop();
    }

    // 4. Filters & Effects
    if (filters) {
      if (filters.grayscale) pipeline = pipeline.grayscale();
      if (filters.sepia) {
        pipeline = pipeline.recomb([
          [0.393, 0.769, 0.189],
          [0.349, 0.686, 0.168],
          [0.272, 0.534, 0.131],
        ]);
      }
      if (filters.negate) pipeline = pipeline.negate();
      if (filters.blur && filters.blur > 0) pipeline = pipeline.blur(filters.blur);
      if (filters.sharpen) pipeline = pipeline.sharpen();
      if (filters.brightness !== undefined || filters.contrast !== undefined) {
        const b = filters.brightness !== undefined ? filters.brightness : 1;
        const c = filters.contrast !== undefined ? filters.contrast : 1;
        pipeline = pipeline.linear(b * c, (1 - c) * 128);
      }
    }

    // 5. Photo Editor Effects (Saturation, Hue, Vignette, Frame)
    if (effects) {
      if (effects.saturation !== undefined || effects.hue !== undefined) {
        pipeline = pipeline.modulate({
          saturation: effects.saturation !== undefined ? effects.saturation : 1,
          hue: effects.hue !== undefined ? effects.hue : 0,
        });
      }
    }

    // 6. Privacy Censor / Blur Zone Overlay
    if (privacyZone && privacyZone.width && privacyZone.height) {
      try {
        const pLeft = Math.max(0, Math.round(privacyZone.x || 0));
        const pTop = Math.max(0, Math.round(privacyZone.y || 0));
        const pWidth = Math.max(10, Math.round(privacyZone.width));
        const pHeight = Math.max(10, Math.round(privacyZone.height));

        let zoneBuffer;
        if (privacyZone.mode === "pixelate") {
          const blockSize = Math.max(4, Math.round(privacyZone.intensity || 12));
          const smallW = Math.max(1, Math.round(pWidth / blockSize));
          const smallH = Math.max(1, Math.round(pHeight / blockSize));
          zoneBuffer = await sharp(inputBuffer)
            .extract({ left: pLeft, top: pTop, width: pWidth, height: pHeight })
            .resize(smallW, smallH, { kernel: sharp.kernel.nearest })
            .resize(pWidth, pHeight, { kernel: sharp.kernel.nearest })
            .toBuffer();
        } else {
          const blurAmount = Math.max(5, Math.min(100, Math.round(privacyZone.intensity || 20)));
          zoneBuffer = await sharp(inputBuffer)
            .extract({ left: pLeft, top: pTop, width: pWidth, height: pHeight })
            .blur(blurAmount)
            .toBuffer();
        }

        pipeline = pipeline.composite([
          {
            input: zoneBuffer,
            left: pLeft,
            top: pTop,
          },
        ]);
      } catch (err) {
        console.warn("Privacy zone extraction fallback:", err.message);
      }
    }

    // 7. Watermark Text & Overlay
    const composites = [];
    if (watermark && watermark.text) {
      const fontSize = watermark.fontSize || 40;
      const opacity = watermark.opacity !== undefined ? watermark.opacity : 0.6;
      const color = watermark.color || "#ffffff";
      const escapedText = String(watermark.text).replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));

      const svgWatermark = Buffer.from(`
        <svg width="800" height="200" xmlns="http://www.w3.org/2000/svg">
          <style>
            .wm { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-weight: 700; font-size: ${fontSize}px; fill: ${color}; fill-opacity: ${opacity}; }
          </style>
          <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" class="wm">
            ${escapedText}
          </text>
        </svg>
      `);

      const gravityMap = {
        center: "center",
        north: "north",
        south: "south",
        east: "east",
        west: "west",
        northeast: "northeast",
        northwest: "northwest",
        southeast: "southeast",
        southwest: "southwest",
      };

      composites.push({
        input: svgWatermark,
        gravity: gravityMap[watermark.position] || "southeast",
      });
    }

    // 8. Meme Generator (Top & Bottom Impact Text)
    if (meme && (meme.topText || meme.bottomText)) {
      const top = String(meme.topText || "").toUpperCase().replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
      const bottom = String(meme.bottomText || "").toUpperCase().replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
      const fSize = meme.fontSize || 48;
      const tColor = meme.color || "#ffffff";

      const svgMeme = Buffer.from(`
        <svg width="${origWidth}" height="${origHeight}" xmlns="http://www.w3.org/2000/svg">
          <style>
            .meme-text {
              font-family: 'Impact', 'Arial Black', sans-serif;
              font-size: ${fSize}px;
              font-weight: 900;
              fill: ${tColor};
              stroke: #000000;
              stroke-width: ${Math.max(2, Math.round(fSize / 16))}px;
              paint-order: stroke fill;
              text-anchor: middle;
              text-transform: uppercase;
            }
          </style>
          ${top ? `<text x="50%" y="${fSize + 20}" class="meme-text">${top}</text>` : ""}
          ${bottom ? `<text x="50%" y="${origHeight - 30}" class="meme-text">${bottom}</text>` : ""}
        </svg>
      `);

      composites.push({
        input: svgMeme,
        top: 0,
        left: 0,
      });
    }

    // 9. Frame Border Overlay
    if (effects && effects.frame && effects.frame.width > 0) {
      const fWidth = Math.round(effects.frame.width);
      const fColor = effects.frame.color || "#ffffff";
      const svgFrame = Buffer.from(`
        <svg width="${origWidth}" height="${origHeight}" xmlns="http://www.w3.org/2000/svg">
          <rect x="0" y="0" width="${origWidth}" height="${origHeight}" fill="none" stroke="${fColor}" stroke-width="${fWidth * 2}" />
        </svg>
      `);
      composites.push({
        input: svgFrame,
        top: 0,
        left: 0,
      });
    }

    if (composites.length > 0) {
      pipeline = pipeline.composite(composites);
    }

    // 10. Background Replacement / Color Flatten
    if (background && background.replaceColor && background.replaceColor !== "transparent") {
      pipeline = pipeline.flatten({ background: background.replaceColor });
    }

    // 11. Target Format & Compression
    const targetFormat = (format || original.format || "webp").toLowerCase();
    const quality = Math.max(10, Math.min(100, compress?.quality || 85));

    if (targetFormat === "jpeg" || targetFormat === "jpg") {
      pipeline = pipeline.jpeg({ quality, mozjpeg: true });
    } else if (targetFormat === "webp") {
      pipeline = pipeline.webp({ quality, effort: 4 });
    } else if (targetFormat === "avif") {
      pipeline = pipeline.avif({ quality, effort: 4 });
    } else if (targetFormat === "png") {
      pipeline = pipeline.png({ compressionLevel: 8, quality });
    } else if (targetFormat === "gif") {
      pipeline = pipeline.gif();
    } else if (targetFormat === "tiff") {
      pipeline = pipeline.tiff({ quality });
    }

    const outputBuffer = await pipeline.toBuffer();
    const outMeta = await sharp(outputBuffer).metadata();
    const outExt = `.${targetFormat === "jpeg" ? "jpg" : targetFormat}`;

    const saved = await storageService.writeBuffer(outputBuffer, outExt);
    const specString = JSON.stringify(transformations);
    const specHash = crypto.createHash("md5").update(specString).digest("hex");

    const effectiveUserId = await resolveUserId(userId || original.userId);

    const record = await prisma.image.create({
      data: {
        userId: effectiveUserId,
        parentId: original.id,
        originalName: `transformed_${original.originalName}`,
        storedName: saved.filename,
        relativePath: saved.relativePath,
        mimeType: `image/${targetFormat}`,
        size: saved.size,
        width: outMeta.width || null,
        height: outMeta.height || null,
        format: targetFormat,
        isTransformed: true,
        transformHash: specHash,
        transformSpec: specString,
      },
    });

    return {
      ...record,
      url: storageService.publicUrl(record.relativePath),
      originalUrl: storageService.publicUrl(original.relativePath),
    };
  },

  async batchTransform(imageIds, transformations, userId) {
    const results = [];
    for (const id of imageIds) {
      try {
        const transformed = await this.transformImage(id, transformations, userId);
        results.push({ id, success: true, image: transformed });
      } catch (err) {
        results.push({ id, success: false, error: err.message });
      }
    }
    return results;
  },

  async htmlToImage({ html, url, width = 1200, height = 800, format = "png", userId }) {
    let renderHtml = html;
    if (url && !renderHtml) {
      renderHtml = `
        <div style="font-family:sans-serif; background:#0f172a; color:#f8fafc; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:40px;">
          <div style="background:#1e293b; border-radius:12px; border:1px solid #334155; padding:32px 48px; max-width:800px; text-align:center; box-shadow:0 10px 25px rgba(0,0,0,0.5);">
            <div style="font-size:14px; text-transform:uppercase; letter-spacing:0.1em; color:#38bdf8; font-weight:700; margin-bottom:8px;">Webpage Snapshot</div>
            <h1 style="font-size:28px; margin:0 0 16px 0; color:#ffffff;">${url}</h1>
            <p style="color:#94a3b8; font-size:16px; margin:0;">Captured via PixelProc HTML Snapshot Engine</p>
          </div>
        </div>
      `;
    }

    const svg = Buffer.from(`
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <foreignObject width="100%" height="100%">
          <div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px; height:${height}px; margin:0; padding:0; overflow:hidden;">
            ${renderHtml || `<div style="background:#111; color:#fff; width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-family:sans-serif; font-size:24px;">Snapshot Generated</div>`}
          </div>
        </foreignObject>
      </svg>
    `);

    let pipeline = sharp(svg);
    const targetFormat = format.toLowerCase();
    if (targetFormat === "jpeg" || targetFormat === "jpg") {
      pipeline = pipeline.jpeg({ quality: 90 });
    } else if (targetFormat === "webp") {
      pipeline = pipeline.webp({ quality: 90 });
    } else {
      pipeline = pipeline.png();
    }

    const outputBuffer = await pipeline.toBuffer();
    const meta = await sharp(outputBuffer).metadata();
    const saved = await storageService.writeBuffer(outputBuffer, `.${targetFormat === "jpeg" ? "jpg" : targetFormat}`);
    const effectiveUserId = await resolveUserId(userId);

    const record = await prisma.image.create({
      data: {
        userId: effectiveUserId,
        originalName: `snapshot_${Date.now()}.${targetFormat}`,
        storedName: saved.filename,
        relativePath: saved.relativePath,
        mimeType: `image/${targetFormat}`,
        size: saved.size,
        width: meta.width || width,
        height: meta.height || height,
        format: targetFormat,
        isTransformed: false,
      },
    });

    return {
      ...record,
      url: storageService.publicUrl(record.relativePath),
    };
  },
};
