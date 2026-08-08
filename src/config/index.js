import dotenv from "dotenv";
import path from "node:path";

dotenv.config();

function env(key, fallback) {
  const v = process.env[key];
  return v === undefined || v === "" ? fallback : v;
}

function num(key, fallback) {
  const v = Number(process.env[key]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..", "..");

export const config = {
  env: env("NODE_ENV", "development"),
  port: num("PORT", 3000),
  jwt: {
    secret: env("JWT_SECRET", "dev-secret-change-me"),
    expiresIn: env("JWT_EXPIRES_IN", "7d"),
  },
  bcryptRounds: num("BCRYPT_ROUNDS", 10),
  storage: {
    dir: env("STORAGE_DIR", "uploads"),
    baseUrl: env("BASE_URL", "http://localhost:3000"),
  },
  rateLimit: {
    windowMin: num("RATE_LIMIT_WINDOW_MIN", 1),
    transformMax: num("RATE_LIMIT_TRANSFORM_MAX", 30),
    globalMax: num("RATE_LIMIT_GLOBAL_MAX", 100),
  },
  rootDir: projectRoot,
};

export const storageRoot = path.resolve(config.rootDir, config.storage.dir);
