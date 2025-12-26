const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { User } = require('../models');
const logger = require('../utils/logger');

/**
 * Verify JWT token from HttpOnly cookie
 */
const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies?.token;
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please login.',
      });
    }
    
    // Verify token
    const decoded = jwt.verify(token, config.jwt.secret);
    
    // Find user
    const user = await User.findByPk(decoded.userId);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found.',
      });
    }
    
    // Check session timeout
    if (user.last_activity) {
      const lastActivity = new Date(user.last_activity);
      const now = new Date();
      const diffMinutes = (now - lastActivity) / (1000 * 60);
      
      if (diffMinutes > config.session.timeoutMinutes) {
        res.clearCookie('token');
        return res.status(401).json({
          success: false,
          message: 'Session expired due to inactivity. Please login again.',
        });
      }
    }
    
    // Update last activity
    await user.update({ last_activity: new Date() });
    
    // Attach user to request
    req.user = user;
    req.userId = user.id;
    
    next();
  } catch (error) {
    logger.error('Authentication error:', error.message);
    
    if (error.name === 'TokenExpiredError') {
      res.clearCookie('token');
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please login again.',
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      res.clearCookie('token');
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Please login again.',
      });
    }
    
    return res.status(500).json({
      success: false,
      message: 'Authentication failed.',
    });
  }
};

/**
 * Generate JWT token
 */
const generateToken = (userId) => {
  return jwt.sign({ userId }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
};

/**
 * Set token cookie
 */
const setTokenCookie = (res, token) => {
  res.cookie('token', token, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'strict',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  });
};

/**
 * Clear token cookie
 */
const clearTokenCookie = (res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'strict',
  });
};

module.exports = {
  authenticate,
  generateToken,
  setTokenCookie,
  clearTokenCookie,
};








