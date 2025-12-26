const express = require('express');
const router = express.Router();
const {
  getHostings,
  getHosting,
  createHosting,
  updateHosting,
  deleteHosting,
  getPassword,
} = require('../controllers/hostingController');
const { authenticate } = require('../middleware/auth');
const { sensitiveOpLimiter } = require('../middleware/rateLimiter');

// All routes require authentication
router.use(authenticate);

router.route('/')
  .get(getHostings)
  .post(createHosting);

router.route('/:id')
  .get(getHosting)
  .put(updateHosting)
  .delete(deleteHosting);

// Password retrieval (rate limited)
router.get('/:id/password/:type', sensitiveOpLimiter, getPassword);

module.exports = router;
