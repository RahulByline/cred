const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const credentialRoutes = require('./credentialRoutes');
const hostingRoutes = require('./hostingRoutes');
const domainRoutes = require('./domainRoutes');
const domainMappingRoutes = require('./domainMappingRoutes');
const dashboardRoutes = require('./dashboardRoutes');

// API Routes
router.use('/auth', authRoutes);
router.use('/credentials', credentialRoutes);
router.use('/hosting', hostingRoutes);
router.use('/domains', domainRoutes);
router.use('/domain-mappings', domainMappingRoutes);
router.use('/dashboard', dashboardRoutes);

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Byline Credentials API is running',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;








