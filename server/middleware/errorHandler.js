const logger = require('../utils/logger');
const config = require('../config/env');

/**
 * Not Found Handler
 */
const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

/**
 * Global Error Handler
 */
const errorHandler = (err, req, res, next) => {
  // Log error
  logger.error(`${err.message} - ${req.method} ${req.originalUrl} - ${req.ip}`);
  
  // Determine status code
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  
  // Handle specific error types
  if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    return res.status(statusCode).json({
      success: false,
      message: 'Validation error',
      errors: err.errors.map(e => ({
        field: e.path,
        message: e.message,
      })),
    });
  }
  
  if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    return res.status(statusCode).json({
      success: false,
      message: 'Duplicate entry',
      errors: err.errors.map(e => ({
        field: e.path,
        message: `${e.path} already exists`,
      })),
    });
  }
  
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400;
    return res.status(statusCode).json({
      success: false,
      message: 'Invalid reference',
    });
  }
  
  // Default error response
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(config.nodeEnv === 'development' && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };








