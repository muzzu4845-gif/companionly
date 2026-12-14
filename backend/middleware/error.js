import { ApiError } from '../utils/ApiError.js';

export const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong.';
  let details = err.details;

  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier supplied.';
  }
  if (err.name === 'ValidationError') {
    status = 400;
    message = 'Please check the submitted information.';
    details = Object.values(err.errors).map((e) => e.message);
  }
  if (err.code === 11000) {
    status = 409;
    message = 'That record already exists.';
    details = Object.keys(err.keyValue || {});
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    status = 400;
    message = 'Image is too large.';
  }

  if (status >= 500) console.error('[error]', err);

  res.status(status).json({
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(process.env.NODE_ENV !== 'production' && status >= 500 ? { stack: err.stack } : {}),
  });
};
