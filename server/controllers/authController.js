const { User } = require('../models');
const { generateToken, setTokenCookie, clearTokenCookie } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');
const config = require('../config/env');
const logger = require('../utils/logger');
const bcrypt = require('bcryptjs');

/**
 * @desc    Login with PIN
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
  try {
    const { pin } = req.body;
    
    if (!pin) {
      return res.status(400).json({
        success: false,
        message: 'PIN is required',
      });
    }
    
    // Validate PIN format (4-6 digits)
    if (!/^\d{4,6}$/.test(pin)) {
      return res.status(400).json({
        success: false,
        message: 'PIN must be 4-6 digits',
      });
    }
    
    // Find user (single user system)
    let user = await User.findOne({ where: { username: 'admin' } });
    
    // First time setup - create admin user with provided PIN
    if (!user) {
      user = await User.create({
        username: 'admin',
        pin_hash: pin,
      });
      
      const token = generateToken(user.id);
      setTokenCookie(res, token);
      
      await user.update({
        last_login: new Date(),
        last_activity: new Date(),
      });
      
      await logActivity({
        userId: user.id,
        action: 'LOGIN',
        entityType: 'USER',
        details: { firstTimeSetup: true },
        req,
      });
      
      return res.status(200).json({
        success: true,
        message: 'Account created and logged in successfully',
        data: {
          isFirstLogin: true,
        },
      });
    }
    
    // Check if account is locked
    if (user.isLocked()) {
      const remainingMinutes = Math.ceil(
        (new Date(user.locked_until) - new Date()) / (1000 * 60)
      );
      
      return res.status(423).json({
        success: false,
        message: `Account locked. Try again in ${remainingMinutes} minutes.`,
      });
    }
    
    // Verify PIN
    const isValid = await user.verifyPin(pin);
    
    if (!isValid) {
      // Increment failed attempts
      const newAttempts = user.failed_attempts + 1;
      const updates = { failed_attempts: newAttempts };
      
      // Lock account if max attempts reached
      if (newAttempts >= config.session.maxLoginAttempts) {
        updates.locked_until = new Date(
          Date.now() + config.session.lockoutDurationMinutes * 60 * 1000
        );
        updates.failed_attempts = 0;
        
        await user.update(updates);
        
        await logActivity({
          userId: user.id,
          action: 'LOGIN_FAILED',
          entityType: 'USER',
          details: { reason: 'Account locked due to max attempts' },
          req,
        });
        
        return res.status(423).json({
          success: false,
          message: `Too many failed attempts. Account locked for ${config.session.lockoutDurationMinutes} minutes.`,
        });
      }
      
      await user.update(updates);
      
      await logActivity({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entityType: 'USER',
        details: { attemptsRemaining: config.session.maxLoginAttempts - newAttempts },
        req,
      });
      
      return res.status(401).json({
        success: false,
        message: 'Invalid PIN',
        attemptsRemaining: config.session.maxLoginAttempts - newAttempts,
      });
    }
    
    // Successful login
    await user.update({
      failed_attempts: 0,
      locked_until: null,
      last_login: new Date(),
      last_activity: new Date(),
    });
    
    const token = generateToken(user.id);
    setTokenCookie(res, token);
    
    await logActivity({
      userId: user.id,
      action: 'LOGIN',
      entityType: 'USER',
      details: { success: true },
      req,
    });
    
    logger.info(`User logged in: ${user.username}`);
    
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        settings: user.settings,
      },
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
    });
  }
};

/**
 * @desc    Logout
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = async (req, res) => {
  try {
    await logActivity({
      userId: req.userId,
      action: 'LOGOUT',
      entityType: 'USER',
      req,
    });
    
    clearTokenCookie(res);
    
    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    logger.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout failed',
    });
  }
};

/**
 * @desc    Verify session
 * @route   GET /api/auth/verify
 * @access  Private
 */
const verifySession = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Session valid',
      data: {
        settings: req.user.settings,
      },
    });
  } catch (error) {
    logger.error('Verify session error:', error);
    res.status(500).json({
      success: false,
      message: 'Session verification failed',
    });
  }
};

/**
 * @desc    Change PIN
 * @route   PUT /api/auth/change-pin
 * @access  Private
 */
const changePin = async (req, res) => {
  try {
    const { currentPin, newPin } = req.body;
    
    if (!currentPin || !newPin) {
      return res.status(400).json({
        success: false,
        message: 'Current PIN and new PIN are required',
      });
    }
    
    // Validate new PIN format
    if (!/^\d{4,6}$/.test(newPin)) {
      return res.status(400).json({
        success: false,
        message: 'New PIN must be 4-6 digits',
      });
    }
    
    // Verify current PIN
    const isValid = await req.user.verifyPin(currentPin);
    
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Current PIN is incorrect',
      });
    }
    
    // Update PIN
    await req.user.update({ pin_hash: newPin });
    
    await logActivity({
      userId: req.userId,
      action: 'SETTINGS_CHANGED',
      entityType: 'USER',
      details: { action: 'PIN changed' },
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'PIN changed successfully',
    });
  } catch (error) {
    logger.error('Change PIN error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change PIN',
    });
  }
};

/**
 * @desc    Update settings
 * @route   PUT /api/auth/settings
 * @access  Private
 */
const updateSettings = async (req, res) => {
  try {
    const { darkMode, autoLockMinutes, clipboardClearSeconds } = req.body;
    
    const settings = {
      ...req.user.settings,
      ...(typeof darkMode === 'boolean' && { darkMode }),
      ...(typeof autoLockMinutes === 'number' && { autoLockMinutes }),
      ...(typeof clipboardClearSeconds === 'number' && { clipboardClearSeconds }),
    };
    
    await req.user.update({ settings });
    
    await logActivity({
      userId: req.userId,
      action: 'SETTINGS_CHANGED',
      entityType: 'USER',
      details: { settings },
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'Settings updated successfully',
      data: { settings },
    });
  } catch (error) {
    logger.error('Update settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update settings',
    });
  }
};

module.exports = {
  login,
  logout,
  verifySession,
  changePin,
  updateSettings,
};








