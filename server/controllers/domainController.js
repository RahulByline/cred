const { Domain, Hosting, DomainMapping } = require('../models');
const { logActivity } = require('../middleware/activityLogger');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

/**
 * @desc    Get all domains
 * @route   GET /api/domains
 * @access  Private
 */
const getDomains = async (req, res) => {
  try {
    const { search, status, registrar, page = 1, limit = 20 } = req.query;
    
    const where = { user_id: req.userId };
    
    if (search) {
      where[Op.or] = [
        { domain_name: { [Op.like]: `%${search}%` } },
        { registrar: { [Op.like]: `%${search}%` } },
        { dns_provider: { [Op.like]: `%${search}%` } },
      ];
    }
    
    if (status) where.status = status;
    if (registrar) where.registrar = registrar;
    
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const { count, rows } = await Domain.findAndCountAll({
      where,
      order: [['expiry_date', 'ASC']],
      limit: parseInt(limit),
      offset,
      include: [
        {
          model: Hosting,
          as: 'linkedServer',
          attributes: ['id', 'hosting_provider', 'server_name', 'server_url_or_ip'],
        },
      ],
    });
    
    res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / parseInt(limit)),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    logger.error('Get domains error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch domains',
    });
  }
};

/**
 * @desc    Get single domain
 * @route   GET /api/domains/:id
 * @access  Private
 */
const getDomain = async (req, res) => {
  try {
    const domain = await Domain.findOne({
      where: { id: req.params.id, user_id: req.userId },
      include: [
        {
          model: Hosting,
          as: 'linkedServer',
        },
        {
          model: DomainMapping,
          as: 'mappings',
        },
      ],
    });
    
    if (!domain) {
      return res.status(404).json({
        success: false,
        message: 'Domain not found',
      });
    }
    
    res.status(200).json({
      success: true,
      data: domain,
    });
  } catch (error) {
    logger.error('Get domain error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch domain',
    });
  }
};

/**
 * @desc    Create domain
 * @route   POST /api/domains
 * @access  Private
 */
const createDomain = async (req, res) => {
  try {
    const {
      domain_name,
      registrar,
      registration_date,
      expiry_date,
      auto_renew,
      dns_provider,
      nameservers,
      linked_server_id,
      status,
      privacy_protection,
      yearly_cost,
      currency,
      notes,
    } = req.body;
    
    if (!domain_name) {
      return res.status(400).json({
        success: false,
        message: 'Domain name is required',
      });
    }
    
    // Check if linked server exists
    if (linked_server_id) {
      const hosting = await Hosting.findOne({
        where: { id: linked_server_id, user_id: req.userId },
      });
      if (!hosting) {
        return res.status(400).json({
          success: false,
          message: 'Linked server not found',
        });
      }
    }
    
    const domain = await Domain.create({
      domain_name,
      registrar,
      registration_date,
      expiry_date,
      auto_renew,
      dns_provider,
      nameservers: nameservers || [],
      linked_server_id,
      status,
      privacy_protection,
      yearly_cost,
      currency,
      notes,
      user_id: req.userId,
    });
    
    await logActivity({
      userId: req.userId,
      action: 'CREATE',
      entityType: 'DOMAIN',
      entityId: domain.id,
      entityName: domain.domain_name,
      req,
    });
    
    res.status(201).json({
      success: true,
      message: 'Domain created successfully',
      data: domain,
    });
  } catch (error) {
    logger.error('Create domain error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create domain',
    });
  }
};

/**
 * @desc    Update domain
 * @route   PUT /api/domains/:id
 * @access  Private
 */
const updateDomain = async (req, res) => {
  try {
    const domain = await Domain.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!domain) {
      return res.status(404).json({
        success: false,
        message: 'Domain not found',
      });
    }
    
    const allowedFields = [
      'domain_name',
      'registrar',
      'registration_date',
      'expiry_date',
      'auto_renew',
      'dns_provider',
      'nameservers',
      'linked_server_id',
      'status',
      'privacy_protection',
      'yearly_cost',
      'currency',
      'notes',
    ];
    
    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });
    
    // Validate linked server if provided
    if (updates.linked_server_id) {
      const hosting = await Hosting.findOne({
        where: { id: updates.linked_server_id, user_id: req.userId },
      });
      if (!hosting) {
        return res.status(400).json({
          success: false,
          message: 'Linked server not found',
        });
      }
    }
    
    await domain.update(updates);
    
    await logActivity({
      userId: req.userId,
      action: 'UPDATE',
      entityType: 'DOMAIN',
      entityId: domain.id,
      entityName: domain.domain_name,
      details: { updatedFields: Object.keys(updates) },
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'Domain updated successfully',
      data: domain,
    });
  } catch (error) {
    logger.error('Update domain error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update domain',
    });
  }
};

/**
 * @desc    Delete domain
 * @route   DELETE /api/domains/:id
 * @access  Private
 */
const deleteDomain = async (req, res) => {
  try {
    const domain = await Domain.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!domain) {
      return res.status(404).json({
        success: false,
        message: 'Domain not found',
      });
    }
    
    const name = domain.domain_name;
    await domain.destroy();
    
    await logActivity({
      userId: req.userId,
      action: 'DELETE',
      entityType: 'DOMAIN',
      entityName: name,
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'Domain deleted successfully',
    });
  } catch (error) {
    logger.error('Delete domain error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete domain',
    });
  }
};

/**
 * @desc    Get expiring domains
 * @route   GET /api/domains/expiring
 * @access  Private
 */
const getExpiringDomains = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + parseInt(days));
    
    const domains = await Domain.findAll({
      where: {
        user_id: req.userId,
        expiry_date: {
          [Op.lte]: expiryDate,
          [Op.gte]: new Date(),
        },
      },
      order: [['expiry_date', 'ASC']],
    });
    
    res.status(200).json({
      success: true,
      data: domains,
    });
  } catch (error) {
    logger.error('Get expiring domains error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch expiring domains',
    });
  }
};

/**
 * @desc    Get decrypted password for domain
 * @route   GET /api/domains/:id/password/:type
 * @access  Private
 */
const getPassword = async (req, res) => {
  try {
    const { decrypt } = require('../utils/encrypt');
    const { type } = req.params;
    
    const domain = await Domain.findOne({
      where: { id: req.params.id, user_id: req.userId },
      raw: true,
    });
    
    if (!domain) {
      return res.status(404).json({
        success: false,
        message: 'Domain not found',
      });
    }
    
    let encryptedPassword;
    switch (type) {
      case 'registrar':
        encryptedPassword = domain.registrar_password;
        break;
      case 'dns':
        encryptedPassword = domain.dns_password;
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
      entityType: 'DOMAIN',
      entityId: domain.id,
      entityName: `${domain.domain_name} - ${type}`,
      req,
    });
    
    res.status(200).json({
      success: true,
      data: { password },
    });
  } catch (error) {
    logger.error('Get domain password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve password',
    });
  }
};

module.exports = {
  getDomains,
  getDomain,
  createDomain,
  updateDomain,
  deleteDomain,
  getExpiringDomains,
  getPassword,
};

