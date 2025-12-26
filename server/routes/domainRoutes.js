const express = require('express');
const router = express.Router();
const {
  getDomains,
  getDomain,
  createDomain,
  updateDomain,
  deleteDomain,
  getExpiringDomains,
  getPassword,
} = require('../controllers/domainController');
const { authenticate } = require('../middleware/auth');
const { sensitiveOpLimiter } = require('../middleware/rateLimiter');

// All routes require authentication
router.use(authenticate);

router.get('/expiring', getExpiringDomains);

router.route('/')
  .get(getDomains)
  .post(createDomain);

router.route('/:id')
  .get(getDomain)
  .put(updateDomain)
  .delete(deleteDomain);

// Password retrieval (rate limited)
router.get('/:id/password/:type', sensitiveOpLimiter, getPassword);

module.exports = router;
