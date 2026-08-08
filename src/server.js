import express from "express";
import cors from "cors";
import path from "node:path";
import { config, storageRoot } from "./config/index.js";
import { storageService } from "./services/storage.service.js";
import authRoutes from "./routes/auth.routes.js";
import imageRoutes from "./routes/image.routes.js";
import { globalRateLimit } from "./middleware/rateLimit.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();

// Ensure storage upload dir exists
await storageService.ensureDir();

// Middleware
app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));
app.use(globalRateLimit);

// Serve static uploaded files
app.use("/uploads", express.static(storageRoot));

// Serve static frontend UI from public/
const publicDir = path.resolve(config.rootDir, "public");
app.use(express.static(publicDir));

// API Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/images", imageRoutes);

// Health check endpoint
app.get("/api/v1/health", (_req, res) => {
  res.json({ success: true, status: "healthy", timestamp: new Date().toISOString() });
});

// Fallback to index.html for SPA / UI routes
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) {
    return next();
  }
  res.sendFile(path.join(publicDir, "index.html"));
});

// Error handling
app.use(notFound);
app.use(errorHandler);

const PORT = config.port || 3000;

app.listen(PORT, () => {
  console.log(`🚀 PixelProc Image Processing Studio running at http://localhost:${PORT}`);
});
