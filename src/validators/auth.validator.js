import { z } from "zod";

const username = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(/^[a-zA-Z0-9_.-]+$/, "Username may only contain letters, numbers, and _ . -");

const password = z
  .string()
  .min(6, "Password must be at least 6 characters")
  .max(128, "Password must be at most 128 characters");

export const registerSchema = z.object({
  username,
  password,
});

export const loginSchema = z.object({
  username,
  password,
});
