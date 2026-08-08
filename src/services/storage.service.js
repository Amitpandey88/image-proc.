import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { storageRoot, config } from "../config/index.js";

export const storageService = {
  async ensureDir() {
    await fs.mkdir(storageRoot, { recursive: true });
  },

  fullPath(relativePath) {
    const rel = path.normalize(relativePath).replace(/^(\.\.[/\\])+/, "");
    return path.join(storageRoot, rel);
  },

  relativePath(filename) {
    return path.basename(filename);
  },

  publicUrl(relativePath) {
    return `${config.storage.baseUrl}/uploads/${encodeURIComponent(path.basename(relativePath))}`;
  },

  async exists(relativePath) {
    try {
      await fs.access(this.fullPath(relativePath));
      return true;
    } catch {
      return false;
    }
  },

  async remove(relativePath) {
    try {
      await fs.unlink(this.fullPath(relativePath));
    } catch {
      // ignore missing files
    }
  },

  async writeBuffer(buffer, ext) {
    const filename = `${Date.now()}-${crypto.randomBytes(10).toString("hex")}${ext}`;
    const fullPath = path.join(storageRoot, filename);
    await fs.writeFile(fullPath, buffer);
    return {
      filename,
      relativePath: this.relativePath(filename),
      absolutePath: fullPath,
      size: buffer.length,
    };
  },

  async readBuffer(relativePath) {
    return fs.readFile(this.fullPath(relativePath));
  },

  createReadStream(relativePath) {
    return fs.createReadStream(this.fullPath(relativePath));
  },

  stat(relativePath) {
    return fs.stat(this.fullPath(relativePath));
  },
};
