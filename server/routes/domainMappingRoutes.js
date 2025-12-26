const express = require('express');
const router = express.Router();
const {
  getDomainMappings,
  getDomainMapping,
  createDomainMapping,
  updateDomainMapping,
  deleteDomainMapping,
} = require('../controllers/domainMappingController');
const { authenticate } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

router.route('/')
  .get(getDomainMappings)
  .post(createDomainMapping);

router.route('/:id')
  .get(getDomainMapping)
  .put(updateDomainMapping)
  .delete(deleteDomainMapping);

module.exports = router;








