const { ActivityLog } = require('../models');
const logger = require('../utils/logger');

/**
 * Log activity to database
 */
const logActivity = async ({
  userId,
  action,
  entityType,
  entityId,
  entityName,
  details,
  req,
}) => {
  try {
    await ActivityLog.create({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      entity_name: entityName,
      details,
      ip_address: req?.ip || req?.connection?.remoteAddress,
      user_agent: req?.headers?.['user-agent'],
    });
  } catch (error) {
    logger.error('Failed to log activity:', error.message);
  }
};

/**
 * Activity logging middleware
 */
const activityMiddleware = (action, entityType) => {
  return async (req, res, next) => {
    // Store original json method
    const originalJson = res.json.bind(res);
    
    res.json = async function(data) {
      // Log activity on successful operations
      if (res.statusCode >= 200 && res.statusCode < 300 && req.userId) {
        await logActivity({
          userId: req.userId,
          action,
          entityType,
          entityId: data?.data?.id || req.params?.id,
          entityName: data?.data?.application_name || data?.data?.domain_name || data?.data?.hosting_provider,
          details: { method: req.method, path: req.path },
          req,
        });
      }
      return originalJson(data);
    };
    
    next();
  };
};

module.exports = { logActivity, activityMiddleware };








