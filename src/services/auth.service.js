import bcrypt from "bcryptjs";
import prisma from "../prisma/client.js";
import { config } from "../config/index.js";
import { ApiError } from "../utils/ApiError.js";

async function hashPassword(plain) {
  return bcrypt.hash(plain, config.bcryptRounds);
}

export const authService = {
  async register({ username, password }) {
    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) throw ApiError.conflict("Username already taken");

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { username, passwordHash },
      select: { id: true, username: true, createdAt: true, updatedAt: true },
    });
    return user;
  },

  async login({ username, password }) {
    const user = await prisma.user.findUnique({ where: { username } });
    if (!user) throw ApiError.unauthorized("Invalid username or password");

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw ApiError.unauthorized("Invalid username or password");

    const { passwordHash, ...safe } = user;
    return safe;
  },
};
