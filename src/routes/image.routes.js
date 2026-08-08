import { Router } from "express";
import {
  uploadImage,
  transformImage,
  listImages,
  getImage,
  deleteImage,
} from "../controllers/image.controller.js";
import { upload } from "../middleware/upload.js";
import { transformRateLimit } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import { transformSchema } from "../validators/image.validator.js";

const router = Router();

router.post("/upload", upload.single("image"), uploadImage);
router.post("/:id/transform", transformRateLimit, validate(transformSchema), transformImage);
router.get("/", listImages);
router.get("/:id", getImage);
router.delete("/:id", deleteImage);

export default router;
