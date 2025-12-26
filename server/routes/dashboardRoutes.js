const express = require('express');
const router = express.Router();
const {
  getStats,
  getRecentActivity,
  getExpiringItems,
  getFavorites,
} = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

router.get('/stats', getStats);
router.get('/activity', getRecentActivity);
router.get('/expiring', getExpiringItems);
router.get('/favorites', getFavorites);

module.exports = router;








