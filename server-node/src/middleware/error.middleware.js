import multer from "multer";

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === "LIMIT_FILE_SIZE") {
      message = "File too large. Maximum allowed size is 10 MB.";
    }
  } else if (err.message === "Only PDF files are allowed") {
    statusCode = 400;
  } else if (err.name === "ValidationError") {
    statusCode = 400;
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "Duplicate value already exists";
  } else if (
    err.name === "JsonWebTokenError" ||
    err.name === "TokenExpiredError"
  ) {
    statusCode = 401;
    message = "Unauthorized: Invalid or expired token";
  }

  const isProd = process.env.NODE_ENV === "production";
  return res.status(statusCode).json({
    message: isProd && statusCode === 500 ? "Internal server error" : message,
    ...(isProd ? {} : { stack: err.stack }),
  });
};
