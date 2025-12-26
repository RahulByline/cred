const { Hosting, Domain, DomainMapping } = require('../models');
const { logActivity } = require('../middleware/activityLogger');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

/**
 * @desc    Get all hosting entries
 * @route   GET /api/hosting
 * @access  Private
 */
const getHostings = async (req, res) => {
  try {
    const { search, status, serverType, page = 1, limit = 20 } = req.query;
    
    const where = { user_id: req.userId };
    
    if (search) {
      where[Op.or] = [
        { hosting_provider: { [Op.like]: `%${search}%` } },
        { server_name: { [Op.like]: `%${search}%` } },
        { server_url_or_ip: { [Op.like]: `%${search}%` } },
      ];
    }
    
    if (status) where.status = status;
    if (serverType) where.server_type = serverType;
    
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const { count, rows } = await Hosting.findAndCountAll({
      where,
      order: [['updated_at', 'DESC']],
      limit: parseInt(limit),
      offset,
      include: [
        {
          model: Domain,
          as: 'domains',
          attributes: ['id', 'domain_name', 'status'],
        },
      ],
    });
    
    // Add calculated fields
    const hostings = rows.map(h => ({
      ...h.toJSON(),
      remaining_space_gb: h.remaining_space_gb,
      usage_percentage: h.usage_percentage,
    }));
    
    res.status(200).json({
      success: true,
      data: hostings,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / parseInt(limit)),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    logger.error('Get hostings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch hosting entries',
    });
  }
};

/**
 * @desc    Get single hosting entry
 * @route   GET /api/hosting/:id
 * @access  Private
 */
const getHosting = async (req, res) => {
  try {
    const hosting = await Hosting.findOne({
      where: { id: req.params.id, user_id: req.userId },
      include: [
        {
          model: Domain,
          as: 'domains',
        },
        {
          model: DomainMapping,
          as: 'domainMappings',
        },
      ],
    });
    
    if (!hosting) {
      return res.status(404).json({
        success: false,
        message: 'Hosting entry not found',
      });
    }
    
    const data = {
      ...hosting.toJSON(),
      remaining_space_gb: hosting.remaining_space_gb,
      usage_percentage: hosting.usage_percentage,
    };
    
    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    logger.error('Get hosting error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch hosting entry',
    });
  }
};

/**
 * @desc    Create hosting entry
 * @route   POST /api/hosting
 * @access  Private
 */
const createHosting = async (req, res) => {
  try {
    const {
      hosting_provider,
      server_name,
      server_url_or_ip,
      server_type,
      total_space_gb,
      used_space_gb,
      bandwidth,
      monthly_cost,
      currency,
      expiry_date,
      status,
      login_url,
      notes,
    } = req.body;
    
    if (!hosting_provider) {
      return res.status(400).json({
        success: false,
        message: 'Hosting provider is required',
      });
    }
    
    const hosting = await Hosting.create({
      hosting_provider,
      server_name,
      server_url_or_ip,
      server_type,
      total_space_gb,
      used_space_gb,
      bandwidth,
      monthly_cost,
      currency,
      expiry_date,
      status,
      login_url,
      notes,
      user_id: req.userId,
    });
    
    await logActivity({
      userId: req.userId,
      action: 'CREATE',
      entityType: 'HOSTING',
      entityId: hosting.id,
      entityName: hosting.hosting_provider,
      req,
    });
    
    res.status(201).json({
      success: true,
      message: 'Hosting entry created successfully',
      data: {
        ...hosting.toJSON(),
        remaining_space_gb: hosting.remaining_space_gb,
        usage_percentage: hosting.usage_percentage,
      },
    });
  } catch (error) {
    logger.error('Create hosting error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create hosting entry',
    });
  }
};

/**
 * @desc    Update hosting entry
 * @route   PUT /api/hosting/:id
 * @access  Private
 */
const updateHosting = async (req, res) => {
  try {
    const hosting = await Hosting.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!hosting) {
      return res.status(404).json({
        success: false,
        message: 'Hosting entry not found',
      });
    }
    
    const allowedFields = [
      'hosting_provider',
      'server_name',
      'server_url_or_ip',
      'server_type',
      'total_space_gb',
      'used_space_gb',
      'bandwidth',
      'monthly_cost',
      'currency',
      'expiry_date',
      'status',
      'login_url',
      'notes',
    ];
    
    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });
    
    await hosting.update(updates);
    
    await logActivity({
      userId: req.userId,
      action: 'UPDATE',
      entityType: 'HOSTING',
      entityId: hosting.id,
      entityName: hosting.hosting_provider,
      details: { updatedFields: Object.keys(updates) },
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'Hosting entry updated successfully',
      data: {
        ...hosting.toJSON(),
        remaining_space_gb: hosting.remaining_space_gb,
        usage_percentage: hosting.usage_percentage,
      },
    });
  } catch (error) {
    logger.error('Update hosting error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update hosting entry',
    });
  }
};

/**
 * @desc    Delete hosting entry
 * @route   DELETE /api/hosting/:id
 * @access  Private
 */
const deleteHosting = async (req, res) => {
  try {
    const hosting = await Hosting.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!hosting) {
      return res.status(404).json({
        success: false,
        message: 'Hosting entry not found',
      });
    }
    
    const name = hosting.hosting_provider;
    await hosting.destroy();
    
    await logActivity({
      userId: req.userId,
      action: 'DELETE',
      entityType: 'HOSTING',
      entityName: name,
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'Hosting entry deleted successfully',
    });
  } catch (error) {
    logger.error('Delete hosting error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete hosting entry',
    });
  }
};

/**
 * @desc    Get decrypted password for hosting
 * @route   GET /api/hosting/:id/password/:type
 * @access  Private
 */
const getPassword = async (req, res) => {
  try {
    const { decrypt } = require('../utils/encrypt');
    const { type } = req.params;
    
    const hosting = await Hosting.findOne({
      where: { id: req.params.id, user_id: req.userId },
      raw: true,
    });
    
    if (!hosting) {
      return res.status(404).json({
        success: false,
        message: 'Hosting not found',
      });
    }
    
    let encryptedPassword;
    switch (type) {
      case 'login':
        encryptedPassword = hosting.login_password;
        break;
      case 'ssh':
        encryptedPassword = hosting.ssh_password;
        break;
      case 'ftp':
        encryptedPassword = hosting.ftp_password;
        break;
      case 'database':
        encryptedPassword = hosting.database_password;
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid password type',
        });
    }
    
    const password = encryptedPassword ? decrypt(encryptedPassword) : null;
    
    await logActivity({
      userId: req.userId,
      action: 'COPY_PASSWORD',
      entityType: 'HOSTING',
      entityId: hosting.id,
      entityName: `${hosting.hosting_provider} - ${type}`,
      req,
    });
    
    res.status(200).json({
      success: true,
      data: { password },
    });
  } catch (error) {
    logger.error('Get hosting password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve password',
    });
  }
};

module.exports = {
  getHostings,
  getHosting,
  createHosting,
  updateHosting,
  deleteHosting,
  getPassword,
};

