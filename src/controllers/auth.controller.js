import { authService } from "../services/auth.service.js";
import { signToken } from "../middleware/auth.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);
  const token = signToken(user.id);
  res.status(201).json(ApiResponse.created({ user, token }, "User registered successfully"));
});

export const login = asyncHandler(async (req, res) => {
  const user = await authService.login(req.body);
  const token = signToken(user.id);
  res.json(ApiResponse.success({ user, token }, "Login successful"));
});

export const me = asyncHandler(async (req, res) => {
  res.json(ApiResponse.success({ user: req.user }));
});
