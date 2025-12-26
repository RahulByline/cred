const { DomainMapping, Domain, Hosting, Credential } = require('../models');
const { logActivity } = require('../middleware/activityLogger');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

/**
 * @desc    Get all domain mappings
 * @route   GET /api/domain-mappings
 * @access  Private
 */
const getDomainMappings = async (req, res) => {
  try {
    const { search, sslStatus, page = 1, limit = 20 } = req.query;
    
    const where = { user_id: req.userId };
    
    if (search) {
      where[Op.or] = [
        { application_name: { [Op.like]: `%${search}%` } },
        { primary_domain: { [Op.like]: `%${search}%` } },
        { server_pointed_to: { [Op.like]: `%${search}%` } },
      ];
    }
    
    if (sslStatus) where.ssl_status = sslStatus;
    
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const { count, rows } = await DomainMapping.findAndCountAll({
      where,
      order: [['updated_at', 'DESC']],
      limit: parseInt(limit),
      offset,
      include: [
        {
          model: Domain,
          as: 'primaryDomainRef',
          attributes: ['id', 'domain_name', 'status', 'expiry_date'],
        },
        {
          model: Hosting,
          as: 'hosting',
          attributes: ['id', 'hosting_provider', 'server_name', 'server_url_or_ip'],
        },
        {
          model: Credential,
          as: 'credential',
          attributes: ['id', 'application_name', 'application_url'],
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
    logger.error('Get domain mappings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch domain mappings',
    });
  }
};

/**
 * @desc    Get single domain mapping
 * @route   GET /api/domain-mappings/:id
 * @access  Private
 */
const getDomainMapping = async (req, res) => {
  try {
    const mapping = await DomainMapping.findOne({
      where: { id: req.params.id, user_id: req.userId },
      include: [
        {
          model: Domain,
          as: 'primaryDomainRef',
        },
        {
          model: Hosting,
          as: 'hosting',
        },
        {
          model: Credential,
          as: 'credential',
        },
      ],
    });
    
    if (!mapping) {
      return res.status(404).json({
        success: false,
        message: 'Domain mapping not found',
      });
    }
    
    res.status(200).json({
      success: true,
      data: mapping,
    });
  } catch (error) {
    logger.error('Get domain mapping error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch domain mapping',
    });
  }
};

/**
 * @desc    Create domain mapping
 * @route   POST /api/domain-mappings
 * @access  Private
 */
const createDomainMapping = async (req, res) => {
  try {
    const {
      credential_id,
      application_name,
      primary_domain_id,
      primary_domain,
      secondary_domains,
      hosting_id,
      server_pointed_to,
      ssl_status,
      ssl_provider,
      ssl_expiry_date,
      redirection_type,
      cdn_enabled,
      cdn_provider,
      notes,
    } = req.body;
    
    if (!application_name || !primary_domain) {
      return res.status(400).json({
        success: false,
        message: 'Application name and primary domain are required',
      });
    }
    
    // Validate references
    if (credential_id) {
      const credential = await Credential.findOne({
        where: { id: credential_id, user_id: req.userId },
      });
      if (!credential) {
        return res.status(400).json({
          success: false,
          message: 'Credential not found',
        });
      }
    }
    
    if (primary_domain_id) {
      const domain = await Domain.findOne({
        where: { id: primary_domain_id, user_id: req.userId },
      });
      if (!domain) {
        return res.status(400).json({
          success: false,
          message: 'Primary domain reference not found',
        });
      }
    }
    
    if (hosting_id) {
      const hosting = await Hosting.findOne({
        where: { id: hosting_id, user_id: req.userId },
      });
      if (!hosting) {
        return res.status(400).json({
          success: false,
          message: 'Hosting reference not found',
        });
      }
    }
    
    const mapping = await DomainMapping.create({
      credential_id,
      application_name,
      primary_domain_id,
      primary_domain,
      secondary_domains: secondary_domains || [],
      hosting_id,
      server_pointed_to,
      ssl_status,
      ssl_provider,
      ssl_expiry_date,
      redirection_type,
      cdn_enabled,
      cdn_provider,
      notes,
      user_id: req.userId,
    });
    
    await logActivity({
      userId: req.userId,
      action: 'CREATE',
      entityType: 'DOMAIN_MAPPING',
      entityId: mapping.id,
      entityName: `${application_name} -> ${primary_domain}`,
      req,
    });
    
    res.status(201).json({
      success: true,
      message: 'Domain mapping created successfully',
      data: mapping,
    });
  } catch (error) {
    logger.error('Create domain mapping error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create domain mapping',
    });
  }
};

/**
 * @desc    Update domain mapping
 * @route   PUT /api/domain-mappings/:id
 * @access  Private
 */
const updateDomainMapping = async (req, res) => {
  try {
    const mapping = await DomainMapping.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!mapping) {
      return res.status(404).json({
        success: false,
        message: 'Domain mapping not found',
      });
    }
    
    const allowedFields = [
      'credential_id',
      'application_name',
      'primary_domain_id',
      'primary_domain',
      'secondary_domains',
      'hosting_id',
      'server_pointed_to',
      'ssl_status',
      'ssl_provider',
      'ssl_expiry_date',
      'redirection_type',
      'cdn_enabled',
      'cdn_provider',
      'notes',
    ];
    
    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });
    
    await mapping.update(updates);
    
    await logActivity({
      userId: req.userId,
      action: 'UPDATE',
      entityType: 'DOMAIN_MAPPING',
      entityId: mapping.id,
      entityName: `${mapping.application_name} -> ${mapping.primary_domain}`,
      details: { updatedFields: Object.keys(updates) },
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'Domain mapping updated successfully',
      data: mapping,
    });
  } catch (error) {
    logger.error('Update domain mapping error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update domain mapping',
    });
  }
};

/**
 * @desc    Delete domain mapping
 * @route   DELETE /api/domain-mappings/:id
 * @access  Private
 */
const deleteDomainMapping = async (req, res) => {
  try {
    const mapping = await DomainMapping.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!mapping) {
      return res.status(404).json({
        success: false,
        message: 'Domain mapping not found',
      });
    }
    
    const name = `${mapping.application_name} -> ${mapping.primary_domain}`;
    await mapping.destroy();
    
    await logActivity({
      userId: req.userId,
      action: 'DELETE',
      entityType: 'DOMAIN_MAPPING',
      entityName: name,
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'Domain mapping deleted successfully',
    });
  } catch (error) {
    logger.error('Delete domain mapping error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete domain mapping',
    });
  }
};

module.exports = {
  getDomainMappings,
  getDomainMapping,
  createDomainMapping,
  updateDomainMapping,
  deleteDomainMapping,
};








