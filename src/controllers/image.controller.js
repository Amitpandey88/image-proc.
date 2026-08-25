import prisma from "../prisma/client.js";
import { imageService } from "../services/image.service.js";
import { storageService } from "../services/storage.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import fs from "node:fs/promises";

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest("No image file provided");
  }

  const fileBuffer = await fs.readFile(req.file.path);
  const userId = req.user?.id || null;

  const image = await imageService.processAndSaveImage({
    inputBuffer: fileBuffer,
    originalFilename: req.file.originalname,
    mimeType: req.file.mimetype,
    userId,
  });

  // Clean temp file created by multer
  await fs.unlink(req.file.path).catch(() => {});

  res.status(201).json(ApiResponse.created({ image }, "Image uploaded successfully"));
});

export const transformImage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const transformations = req.body.transformations || req.body;
  const userId = req.user?.id || null;

  const transformed = await imageService.transformImage(id, transformations, userId);

  res.json(ApiResponse.success({ image: transformed }, "Image transformed successfully"));
});

export const batchTransformImages = asyncHandler(async (req, res) => {
  const { imageIds, transformations } = req.body;
  const userId = req.user?.id || null;

  if (!Array.isArray(imageIds) || imageIds.length === 0) {
    throw ApiError.badRequest("Provide at least one image ID for batch transformation");
  }

  const results = await imageService.batchTransform(imageIds, transformations, userId);
  res.json(ApiResponse.success({ results }, "Batch transformations processed"));
});

export const htmlToImage = asyncHandler(async (req, res) => {
  const { url, html, width, height, format } = req.body;
  const image = await imageService.htmlToImage({ url, html, width, height, format });

  res.status(201).json(ApiResponse.created({ image }, "Snapshot rendered successfully"));
});

export const listImages = asyncHandler(async (req, res) => {
  const userId = req.user?.id || null;

  const images = await prisma.image.findMany({
    where: userId ? { userId } : {},
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const formatted = images.map((img) => ({
    ...img,
    url: storageService.publicUrl(img.relativePath),
  }));

  res.json(ApiResponse.success({ images: formatted }));
});

export const getImage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const image = await prisma.image.findUnique({
    where: { id: Number(id) },
    include: { transforms: true, parent: true },
  });

  if (!image) {
    throw ApiError.notFound("Image not found");
  }

  res.json(
    ApiResponse.success({
      image: {
        ...image,
        url: storageService.publicUrl(image.relativePath),
      },
    })
  );
});

export const deleteImage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const image = await prisma.image.findUnique({
    where: { id: Number(id) },
  });

  if (!image) {
    throw ApiError.notFound("Image not found");
  }

  await storageService.remove(image.relativePath);
  await prisma.image.delete({ where: { id: Number(id) } });

  res.json(ApiResponse.success(null, "Image deleted successfully"));
});
