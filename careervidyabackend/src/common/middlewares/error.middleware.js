import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";

export const notFound = (req, res) => res.status(404).json({ success: false, msg: "Route not found", message: "Route not found" });

// Always the LAST middleware. Internal details never leak in production.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  let status = err.statusCode || err.status || 500;
  let message = err.message || "Internal server error";
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = Object.values(err.errors)[0]?.message || "Validation failed";
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err?.code === 11000) {
    status = 409;
    message = `Duplicate value for ${Object.keys(err.keyValue || {}).join(", ") || "field"}`;
  } else if (err?.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "File too large" : err.message;
  } else if (err?.type === "entity.too.large") {
    status = 413;
    message = "Payload too large";
  } else if (err?.type === "entity.parse.failed") {
    status = 400;
    message = "Malformed JSON body";
  }

  if (status >= 500) {
    logger.error("Unhandled error", { id: req.id, path: req.originalUrl, err: err.message, stack: env.isProd ? undefined : err.stack });
    if (env.isProd) message = "Internal server error";
  }

  res.status(status).json({
    success: false,
    message,
    msg: message, // legacy key read by older frontend pages
    ...(err.code && typeof err.code === "string" && { code: err.code }),
    ...(details && { details }),
    ...(!env.isProd && status >= 500 && { stack: err.stack }),
  });
};
