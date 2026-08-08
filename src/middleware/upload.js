import multer from "multer";
import path from "node:path";
import crypto from "node:crypto";
import { storageRoot } from "../config/index.js";
import { ApiError } from "../utils/ApiError.js";

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, storageRoot);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase() || `.${(file.mimetype.split("/")[1] || "bin")}`;
    const name = `${Date.now()}-${crypto.randomBytes(10).toString("hex")}${ext}`;
    cb(null, name);
  },
});

function fileFilter(_req, file, cb) {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/tiff", "image/avif"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(ApiError.unprocessable(`Unsupported file type: ${file.mimetype}`));
  }
}

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE },
});
