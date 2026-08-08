import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError.js";

function pruneStack(error) {
  const clean = { ...error };
  delete clean.stack;
  return clean;
}

export function notFound(_req, res) {
  res.status(404).json({ success: false, error: { message: "Route not found" } });
}

export function errorHandler(err, _req, res, _next) {
  let error = err;

  if (err instanceof ZodError) {
    error = ApiError.unprocessable("Validation failed", err.issues);
  } else if (err instanceof ApiError) {
    // keep as-is
  } else if (err?.name === "MulterError") {
    const code = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    error = new ApiError(code, `Upload error: ${err.message}`);
  } else if (!(err instanceof ApiError)) {
    error = ApiError.internal(err.message || "Internal server error");
  }

  const statusCode = error.statusCode || 500;
  const body = {
    success: false,
    error: {
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    },
  };

  if (statusCode === 500 && process.env.NODE_ENV !== "production") {
    body.error.stack = err.stack;
  }

  if (statusCode >= 500) {
    console.error("[error]", pruneStack(err));
  }

  res.status(statusCode).json(body);
}
