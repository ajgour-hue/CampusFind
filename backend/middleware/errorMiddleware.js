import multer from "multer";

export const notFound = (req, res, next) => {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
};

export const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || "Internal server error";

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === "LIMIT_FILE_SIZE") {
      message = "Image file is too large. Maximum allowed size is 5 MB.";
    } else {
      message = `Upload error: ${err.message}`;
    }
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid identifier format.";
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
    const labels = {
      email: "email address",
      phone: "mobile number",
      rollNumber: "roll number",
    };
    message = `This ${labels[field] || field} is already registered.`;
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    const first = Object.values(err.errors || {})[0];
    message = first?.message || "Validation failed.";
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Invalid or expired session. Please log in again.";
  }

  if (process.env.NODE_ENV !== "production" && statusCode >= 500) {
    console.error("[ERROR]", err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && statusCode >= 500 ? { stack: err.stack } : {}),
  });
};
