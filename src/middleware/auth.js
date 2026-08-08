import jwt from "jsonwebtoken";
import { config } from "../config/index.js";
import prisma from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(ApiError.unauthorized("Missing or invalid Authorization header"));
  }
  const token = header.slice("Bearer ".length).trim();
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    req.user = { id: payload.sub };
    next();
  } catch {
    next(ApiError.unauthorized("Invalid or expired token"));
  }
}

export const loadUser = asyncHandler(async (req, _res, next) => {
  if (!req.user?.id) return next();
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, username: true, createdAt: true, updatedAt: true },
  });
  if (!user) return next(ApiError.unauthorized("User no longer exists"));
  req.user = user;
  next();
});

export function signToken(userId) {
  return jwt.sign({ sub: userId }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}
