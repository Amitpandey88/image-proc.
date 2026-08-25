import { Router } from "express";
import {
  uploadImage,
  transformImage,
  batchTransformImages,
  htmlToImage,
  listImages,
  getImage,
  deleteImage,
} from "../controllers/image.controller.js";
import { upload } from "../middleware/upload.js";
import { transformRateLimit } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import {
  transformSchema,
  batchTransformSchema,
  htmlToImageSchema,
} from "../validators/image.validator.js";

const router = Router();

router.post("/upload", upload.single("image"), uploadImage);
router.post("/batch-transform", transformRateLimit, validate(batchTransformSchema), batchTransformImages);
router.post("/html-to-image", transformRateLimit, validate(htmlToImageSchema), htmlToImage);
router.post("/:id/transform", transformRateLimit, validate(transformSchema), transformImage);
router.get("/", listImages);
router.get("/:id", getImage);
router.delete("/:id", deleteImage);

export default router;
