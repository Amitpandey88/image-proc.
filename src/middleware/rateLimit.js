import rateLimit from "express-rate-limit";
import { config } from "../config/index.js";

const windowMs = config.rateLimit.windowMin * 60 * 1000;

export const globalRateLimit = rateLimit({
  windowMs,
  max: config.rateLimit.globalMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { message: "Too many requests, slow down." } },
});

export const transformRateLimit = rateLimit({
  windowMs,
  max: config.rateLimit.transformMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: "Too many transformation requests, slow down." },
  },
});
