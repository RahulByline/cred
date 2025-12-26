const express = require('express');
const router = express.Router();
const { login, logout, verifySession, changePin, updateSettings } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { loginLimiter, sensitiveOpLimiter } = require('../middleware/rateLimiter');

// Public routes
router.post('/login', loginLimiter, login);

// Protected routes
router.post('/logout', authenticate, logout);
router.get('/verify', authenticate, verifySession);
router.put('/change-pin', authenticate, sensitiveOpLimiter, changePin);
router.put('/settings', authenticate, updateSettings);

module.exports = router;








