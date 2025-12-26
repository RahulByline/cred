const rateLimit = require('express-rate-limit');
const config = require('../config/env');

/**
 * Login rate limiter - stricter limits
 */
const loginLimiter = rateLimit({
  windowMs: config.session.lockoutDurationMinutes * 60 * 1000,
  max: config.session.maxLoginAttempts,
  message: {
    success: false,
    message: `Too many login attempts. Please try again after ${config.session.lockoutDurationMinutes} minutes.`,
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress;
  },
});

/**
 * API rate limiter - general API requests
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Sensitive operations rate limiter
 */
const sensitiveOpLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 requests per minute
  message: {
    success: false,
    message: 'Too many sensitive operations. Please slow down.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  loginLimiter,
  apiLimiter,
  sensitiveOpLimiter,
};








