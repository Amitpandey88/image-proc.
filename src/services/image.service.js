import sharp from "sharp";
import path from "node:path";
import prisma from "../prisma/client.js";
import { storageService } from "./storage.service.js";
import { ApiError } from "../utils/ApiError.js";
import crypto from "node:crypto";

export const imageService = {
  async processAndSaveImage({ inputBuffer, originalFilename, mimeType, userId }) {
    const meta = await sharp(inputBuffer).metadata();
    const ext = path.extname(originalFilename).toLowerCase() || `.${meta.format || "png"}`;
    
    const saved = await storageService.writeBuffer(inputBuffer, ext);
    
    const record = await prisma.image.create({
      data: {
        userId: userId || null,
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

    const {
      resize,
      crop,
      rotate,
      flip,
      mirror,
      watermark,
      compress,
      format,
      filters,
    } = transformations;

    // 1. Resize & Crop
    if (crop) {
      pipeline = pipeline.extract({
        left: Math.max(0, crop.x || 0),
        top: Math.max(0, crop.y || 0),
        width: crop.width,
        height: crop.height,
      });
    } else if (resize) {
      pipeline = pipeline.resize({
        width: resize.width,
        height: resize.height,
        fit: resize.fit || "cover",
        position: resize.position || "center",
      });
    }

    // 2. Rotate & Flip
    if (rotate) {
      pipeline = pipeline.rotate(rotate);
    }
    if (flip) {
      pipeline = pipeline.flip();
    }
    if (mirror) {
      pipeline = pipeline.flop();
    }

    // 3. Filters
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
      if (filters.blur) pipeline = pipeline.blur(filters.blur);
      if (filters.sharpen) pipeline = pipeline.sharpen();
      if (filters.brightness || filters.contrast) {
        pipeline = pipeline.linear(
          filters.brightness !== undefined ? filters.brightness : 1,
          filters.contrast !== undefined ? (filters.contrast - 1) * 128 : 0
        );
      }
    }

    // 4. Watermark text overlay
    if (watermark && watermark.text) {
      const fontSize = watermark.fontSize || 48;
      const opacity = watermark.opacity !== undefined ? watermark.opacity : 0.6;
      const color = watermark.color || "white";

      const svgWatermark = Buffer.from(`
        <svg width="800" height="400" xmlns="http://www.w3.org/2000/svg">
          <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
            font-family="sans-serif" font-size="${fontSize}" font-weight="bold"
            fill="${color}" fill-opacity="${opacity}">
            ${watermark.text}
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

      pipeline = pipeline.composite([
        {
          input: svgWatermark,
          gravity: gravityMap[watermark.position] || "southeast",
        },
      ]);
    }

    // 5. Target Format & Compression
    const targetFormat = (format || original.format || "png").toLowerCase();
    const quality = compress?.quality || 80;

    if (targetFormat === "jpeg" || targetFormat === "jpg") {
      pipeline = pipeline.jpeg({ quality });
    } else if (targetFormat === "webp") {
      pipeline = pipeline.webp({ quality });
    } else if (targetFormat === "avif") {
      pipeline = pipeline.avif({ quality });
    } else if (targetFormat === "png") {
      pipeline = pipeline.png({ compressionLevel: Math.floor((100 - quality) / 10) });
    }

    const outputBuffer = await pipeline.toBuffer();
    const outMeta = await sharp(outputBuffer).metadata();
    const outExt = `.${targetFormat === "jpeg" ? "jpg" : targetFormat}`;

    const saved = await storageService.writeBuffer(outputBuffer, outExt);
    const specString = JSON.stringify(transformations);
    const specHash = crypto.createHash("md5").update(specString).digest("hex");

    const record = await prisma.image.create({
      data: {
        userId: userId || original.userId || null,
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
};
