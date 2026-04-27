import fs from 'fs';
export const errorHandler = (err, req, res, next) => {
  console.error('Error Stack:', err.stack);
  try {
    const log = `[${new Date().toISOString()}] Error: ${err.message}\nStack: ${err.stack}\nPath: ${req.path}\n\n`;
    fs.appendFileSync('error.log', log);
  } catch(e) {}

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({
      success: false,
      message: `${field} already exists`
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired'
    });
  }

  // Cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format'
    });
  }

  // Map generic rate limit messages to 429 if not already set
  let statusCode = err.statusCode || err.status || 500;
  const rateLimitMessage = /rate limit|too many requests|429/i.test(err.message);
  if (!err.statusCode && !err.status && rateLimitMessage) {
    statusCode = 429;
  }

  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};
