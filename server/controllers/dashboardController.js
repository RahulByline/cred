const { Credential, Hosting, Domain, DomainMapping, ActivityLog } = require('../models');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/dashboard/stats
 * @access  Private
 */
const getStats = async (req, res) => {
  try {
    const userId = req.userId;
    
    // Get counts
    const [
      credentialsCount,
      hostingCount,
      domainsCount,
      mappingsCount,
    ] = await Promise.all([
      Credential.count({ where: { user_id: userId } }),
      Hosting.count({ where: { user_id: userId } }),
      Domain.count({ where: { user_id: userId } }),
      DomainMapping.count({ where: { user_id: userId } }),
    ]);
    
    // Get expiring items (next 30 days)
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    
    const [expiringDomains, expiringHosting, expiringSSL] = await Promise.all([
      Domain.count({
        where: {
          user_id: userId,
          expiry_date: {
            [Op.lte]: thirtyDaysFromNow,
            [Op.gte]: new Date(),
          },
        },
      }),
      Hosting.count({
        where: {
          user_id: userId,
          expiry_date: {
            [Op.lte]: thirtyDaysFromNow,
            [Op.gte]: new Date(),
          },
        },
      }),
      DomainMapping.count({
        where: {
          user_id: userId,
          ssl_expiry_date: {
            [Op.lte]: thirtyDaysFromNow,
            [Op.gte]: new Date(),
          },
        },
      }),
    ]);
    
    // Category breakdown
    const [internalApps, externalApps] = await Promise.all([
      Credential.count({ where: { user_id: userId, category: 'Internal' } }),
      Credential.count({ where: { user_id: userId, category: 'External' } }),
    ]);
    
    // Environment breakdown
    const [prodApps, stagingApps, devApps] = await Promise.all([
      Credential.count({ where: { user_id: userId, environment: 'Production' } }),
      Credential.count({ where: { user_id: userId, environment: 'Staging' } }),
      Credential.count({ where: { user_id: userId, environment: 'Development' } }),
    ]);
    
    // Domain status breakdown
    const [activeDomains, expiredDomains, pendingDomains] = await Promise.all([
      Domain.count({ where: { user_id: userId, status: 'Active' } }),
      Domain.count({ where: { user_id: userId, status: 'Expired' } }),
      Domain.count({ where: { user_id: userId, status: 'Pending' } }),
    ]);
    
    // SSL status breakdown
    const [activeSSL, expiredSSL, pendingSSL, noSSL] = await Promise.all([
      DomainMapping.count({ where: { user_id: userId, ssl_status: 'Active' } }),
      DomainMapping.count({ where: { user_id: userId, ssl_status: 'Expired' } }),
      DomainMapping.count({ where: { user_id: userId, ssl_status: 'Pending' } }),
      DomainMapping.count({ where: { user_id: userId, ssl_status: 'None' } }),
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        overview: {
          credentials: credentialsCount,
          hosting: hostingCount,
          domains: domainsCount,
          mappings: mappingsCount,
        },
        expiring: {
          domains: expiringDomains,
          hosting: expiringHosting,
          ssl: expiringSSL,
          total: expiringDomains + expiringHosting + expiringSSL,
        },
        credentials: {
          internal: internalApps,
          external: externalApps,
          production: prodApps,
          staging: stagingApps,
          development: devApps,
        },
        domains: {
          active: activeDomains,
          expired: expiredDomains,
          pending: pendingDomains,
        },
        ssl: {
          active: activeSSL,
          expired: expiredSSL,
          pending: pendingSSL,
          none: noSSL,
        },
      },
    });
  } catch (error) {
    logger.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics',
    });
  }
};

/**
 * @desc    Get recent activity
 * @route   GET /api/dashboard/activity
 * @access  Private
 */
const getRecentActivity = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const activities = await ActivityLog.findAll({
      where: { user_id: req.userId },
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
    });
    
    res.status(200).json({
      success: true,
      data: activities,
    });
  } catch (error) {
    logger.error('Get recent activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent activity',
    });
  }
};

/**
 * @desc    Get expiring items
 * @route   GET /api/dashboard/expiring
 * @access  Private
 */
const getExpiringItems = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const userId = req.userId;
    
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + parseInt(days));
    
    const [domains, hosting, sslCerts] = await Promise.all([
      Domain.findAll({
        where: {
          user_id: userId,
          expiry_date: {
            [Op.lte]: expiryDate,
            [Op.gte]: new Date(),
          },
        },
        order: [['expiry_date', 'ASC']],
        limit: 10,
      }),
      Hosting.findAll({
        where: {
          user_id: userId,
          expiry_date: {
            [Op.lte]: expiryDate,
            [Op.gte]: new Date(),
          },
        },
        order: [['expiry_date', 'ASC']],
        limit: 10,
      }),
      DomainMapping.findAll({
        where: {
          user_id: userId,
          ssl_expiry_date: {
            [Op.lte]: expiryDate,
            [Op.gte]: new Date(),
          },
        },
        order: [['ssl_expiry_date', 'ASC']],
        limit: 10,
      }),
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        domains,
        hosting,
        sslCerts,
      },
    });
  } catch (error) {
    logger.error('Get expiring items error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch expiring items',
    });
  }
};

/**
 * @desc    Get favorites
 * @route   GET /api/dashboard/favorites
 * @access  Private
 */
const getFavorites = async (req, res) => {
  try {
    const credentials = await Credential.findAll({
      where: {
        user_id: req.userId,
        is_favorite: true,
      },
      order: [['updated_at', 'DESC']],
      limit: 10,
      attributes: { exclude: ['encrypted_password'] },
    });
    
    res.status(200).json({
      success: true,
      data: credentials,
    });
  } catch (error) {
    logger.error('Get favorites error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch favorites',
    });
  }
};

module.exports = {
  getStats,
  getRecentActivity,
  getExpiringItems,
  getFavorites,
};








