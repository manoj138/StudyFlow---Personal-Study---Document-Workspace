export const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || "Server Error";

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors || {}).map((e) => e.message).join(", ") || "Validation failed";
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path || "identifier"}`;
  } else if (err.code === "LIMIT_FILE_SIZE") {
    statusCode = 400;
    message = "Uploaded file exceeds the maximum allowed size.";
  }

  console.error(`[Error Handler] ${statusCode} ${message}`, err.stack);
  res.status(statusCode).json({
    success: false,
    error: message,
    stack: process.env.NODE_ENV === "production" ? null : err.stack
  });
};
