const { Credential, CredentialUser, DomainMapping } = require('../models');
const { logActivity } = require('../middleware/activityLogger');
const logger = require('../utils/logger');
const { Op } = require('sequelize');
const { decrypt } = require('../utils/encrypt');

/**
 * @desc    Get all credentials
 * @route   GET /api/credentials
 * @access  Private
 */
const getCredentials = async (req, res) => {
  try {
    const { 
      search, 
      category, 
      environment, 
      tags,
      favorite,
      page = 1, 
      limit = 20 
    } = req.query;
    
    const where = { user_id: req.userId };
    
    if (search) {
      where[Op.or] = [
        { application_name: { [Op.like]: `%${search}%` } },
        { application_url: { [Op.like]: `%${search}%` } },
        { notes: { [Op.like]: `%${search}%` } },
      ];
    }
    
    if (category) where.category = category;
    if (environment) where.environment = environment;
    if (favorite === 'true') where.is_favorite = true;
    
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const { count, rows } = await Credential.findAndCountAll({
      where,
      order: [['updated_at', 'DESC']],
      limit: parseInt(limit),
      offset,
      include: [
        {
          model: CredentialUser,
          as: 'users',
          attributes: ['id', 'user_label', 'username_or_email', 'role', 'is_primary', 'notes'],
        },
        {
          model: DomainMapping,
          as: 'domainMappings',
          attributes: ['id', 'primary_domain'],
        },
      ],
    });
    
    // Return credentials with user count
    const credentials = rows.map(cred => {
      const data = cred.toJSON();
      data.user_count = data.users?.length || 0;
      // Remove password data from users list
      if (data.users) {
        data.users = data.users.map(u => ({
          ...u,
          has_password: true, // We know they have passwords if they're in the list
        }));
      }
      return data;
    });
    
    res.status(200).json({
      success: true,
      data: credentials,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / parseInt(limit)),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    logger.error('Get credentials error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch credentials',
    });
  }
};

/**
 * @desc    Get single credential with all users
 * @route   GET /api/credentials/:id
 * @access  Private
 */
const getCredential = async (req, res) => {
  try {
    const credential = await Credential.findOne({
      where: { id: req.params.id, user_id: req.userId },
      include: [
        {
          model: CredentialUser,
          as: 'users',
        },
        {
          model: DomainMapping,
          as: 'domainMappings',
        },
      ],
    });
    
    if (!credential) {
      return res.status(404).json({
        success: false,
        message: 'Credential not found',
      });
    }
    
    const data = credential.toJSON();
    
    // Hide passwords in response, only show has_password flag
    if (data.users) {
      data.users = data.users.map(u => ({
        ...u,
        has_password: !!u.encrypted_password,
        encrypted_password: undefined,
      }));
    }
    
    await logActivity({
      userId: req.userId,
      action: 'VIEW',
      entityType: 'CREDENTIAL',
      entityId: credential.id,
      entityName: credential.application_name,
      req,
    });
    
    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    logger.error('Get credential error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch credential',
    });
  }
};

/**
 * @desc    Get password for a specific credential user
 * @route   GET /api/credentials/:id/users/:userId/password
 * @access  Private
 */
const getPassword = async (req, res) => {
  try {
    const credential = await Credential.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!credential) {
      return res.status(404).json({
        success: false,
        message: 'Credential not found',
      });
    }
    
    const credUser = await CredentialUser.findOne({
      where: { id: req.params.userId, credential_id: credential.id },
      raw: true, // Get raw data from database
    });
    
    if (!credUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    // Manually decrypt the password since raw: true bypasses getters
    const encryptedValue = credUser.encrypted_password;
    logger.info(`Getting password - encrypted value exists: ${encryptedValue ? 'YES' : 'NO'}`);
    
    const decryptedPassword = encryptedValue ? decrypt(encryptedValue) : null;
    logger.info(`Decrypted password: ${decryptedPassword ? 'SUCCESS (length: ' + decryptedPassword.length + ')' : 'NULL'}`);
    
    await logActivity({
      userId: req.userId,
      action: 'COPY_PASSWORD',
      entityType: 'CREDENTIAL',
      entityId: credential.id,
      entityName: `${credential.application_name} - ${credUser.user_label}`,
      req,
    });
    
    res.status(200).json({
      success: true,
      data: {
        password: decryptedPassword,
      },
    });
  } catch (error) {
    logger.error('Get password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch password',
    });
  }
};

/**
 * @desc    Create credential with users
 * @route   POST /api/credentials
 * @access  Private
 */
const createCredential = async (req, res) => {
  try {
    const {
      application_name,
      category,
      application_url,
      github_repo_link,
      environment,
      tags,
      notes,
      is_favorite,
      users, // Array of user credentials
    } = req.body;
    
    if (!application_name) {
      return res.status(400).json({
        success: false,
        message: 'Application name is required',
      });
    }
    
    const credential = await Credential.create({
      application_name,
      category,
      application_url,
      github_repo_link,
      environment,
      tags: tags || [],
      notes,
      is_favorite: is_favorite || false,
      user_id: req.userId,
    });
    
    // Create credential users if provided
    if (users && Array.isArray(users) && users.length > 0) {
      const credentialUsers = users.map((user, index) => ({
        credential_id: credential.id,
        user_label: user.user_label || `User ${index + 1}`,
        username_or_email: user.username_or_email,
        encrypted_password: user.password, // Setter will encrypt this
        role: user.role,
        notes: user.notes,
        is_primary: index === 0,
      }));
      
      // Use individualHooks: true to ensure setters (encryption) are called
      await CredentialUser.bulkCreate(credentialUsers, { individualHooks: true });
    }
    
    // Fetch the complete credential with users
    const fullCredential = await Credential.findByPk(credential.id, {
      include: [{ model: CredentialUser, as: 'users' }],
    });
    
    await logActivity({
      userId: req.userId,
      action: 'CREATE',
      entityType: 'CREDENTIAL',
      entityId: credential.id,
      entityName: credential.application_name,
      req,
    });
    
    const data = fullCredential.toJSON();
    if (data.users) {
      data.users = data.users.map(u => ({
        ...u,
        has_password: !!u.encrypted_password,
        encrypted_password: undefined,
      }));
    }
    
    res.status(201).json({
      success: true,
      message: 'Credential created successfully',
      data,
    });
  } catch (error) {
    logger.error('Create credential error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create credential',
    });
  }
};

/**
 * @desc    Update credential
 * @route   PUT /api/credentials/:id
 * @access  Private
 */
const updateCredential = async (req, res) => {
  try {
    const credential = await Credential.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!credential) {
      return res.status(404).json({
        success: false,
        message: 'Credential not found',
      });
    }
    
    const {
      application_name,
      category,
      application_url,
      github_repo_link,
      environment,
      tags,
      notes,
      is_favorite,
    } = req.body;
    
    const updates = {};
    if (application_name !== undefined) updates.application_name = application_name;
    if (category !== undefined) updates.category = category;
    if (application_url !== undefined) updates.application_url = application_url;
    if (github_repo_link !== undefined) updates.github_repo_link = github_repo_link;
    if (environment !== undefined) updates.environment = environment;
    if (tags !== undefined) updates.tags = tags;
    if (notes !== undefined) updates.notes = notes;
    if (is_favorite !== undefined) updates.is_favorite = is_favorite;
    
    await credential.update(updates);
    
    // Fetch updated credential with users
    const fullCredential = await Credential.findByPk(credential.id, {
      include: [{ model: CredentialUser, as: 'users' }],
    });
    
    await logActivity({
      userId: req.userId,
      action: 'UPDATE',
      entityType: 'CREDENTIAL',
      entityId: credential.id,
      entityName: credential.application_name,
      details: { updatedFields: Object.keys(updates) },
      req,
    });
    
    const data = fullCredential.toJSON();
    if (data.users) {
      data.users = data.users.map(u => ({
        ...u,
        has_password: !!u.encrypted_password,
        encrypted_password: undefined,
      }));
    }
    
    res.status(200).json({
      success: true,
      message: 'Credential updated successfully',
      data,
    });
  } catch (error) {
    logger.error('Update credential error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update credential',
    });
  }
};

/**
 * @desc    Add user to credential
 * @route   POST /api/credentials/:id/users
 * @access  Private
 */
const addCredentialUser = async (req, res) => {
  try {
    // Debug: Log the entire request body
    logger.info(`Request body: ${JSON.stringify(req.body)}`);
    
    const credential = await Credential.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!credential) {
      return res.status(404).json({
        success: false,
        message: 'Credential not found',
      });
    }
    
    const { user_label, username_or_email, password, role, notes, is_primary } = req.body;
    
    // Debug logging
    logger.info(`Adding user - password received: ${password ? 'YES (length: ' + password.length + ')' : 'NO'}`);
    
    if (!user_label) {
      return res.status(400).json({
        success: false,
        message: 'User label is required',
      });
    }
    
    // If this is primary, unset other primaries
    if (is_primary) {
      await CredentialUser.update(
        { is_primary: false },
        { where: { credential_id: credential.id } }
      );
    }
    
    const credUser = await CredentialUser.create({
      credential_id: credential.id,
      user_label,
      username_or_email,
      encrypted_password: password,
      role,
      notes,
      is_primary: is_primary || false,
    });
    
    // Debug: Check what was stored
    const rawUser = await CredentialUser.findByPk(credUser.id, { raw: true });
    logger.info(`Stored encrypted_password: ${rawUser.encrypted_password ? 'EXISTS' : 'NULL'}`);
    
    await logActivity({
      userId: req.userId,
      action: 'UPDATE',
      entityType: 'CREDENTIAL',
      entityId: credential.id,
      entityName: `${credential.application_name} - Added user: ${user_label}`,
      req,
    });
    
    res.status(201).json({
      success: true,
      message: 'User added successfully',
      data: {
        ...credUser.toJSON(),
        has_password: !!credUser.encrypted_password,
        encrypted_password: undefined,
      },
    });
  } catch (error) {
    logger.error('Add credential user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add user',
    });
  }
};

/**
 * @desc    Update credential user
 * @route   PUT /api/credentials/:id/users/:userId
 * @access  Private
 */
const updateCredentialUser = async (req, res) => {
  try {
    const credential = await Credential.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!credential) {
      return res.status(404).json({
        success: false,
        message: 'Credential not found',
      });
    }
    
    const credUser = await CredentialUser.findOne({
      where: { id: req.params.userId, credential_id: credential.id },
    });
    
    if (!credUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    const { user_label, username_or_email, password, role, notes, is_primary } = req.body;
    
    const updates = {};
    if (user_label !== undefined) updates.user_label = user_label;
    if (username_or_email !== undefined) updates.username_or_email = username_or_email;
    if (password !== undefined) updates.encrypted_password = password;
    if (role !== undefined) updates.role = role;
    if (notes !== undefined) updates.notes = notes;
    
    // Handle primary flag
    if (is_primary !== undefined) {
      if (is_primary) {
        await CredentialUser.update(
          { is_primary: false },
          { where: { credential_id: credential.id } }
        );
      }
      updates.is_primary = is_primary;
    }
    
    await credUser.update(updates);
    
    await logActivity({
      userId: req.userId,
      action: 'UPDATE',
      entityType: 'CREDENTIAL',
      entityId: credential.id,
      entityName: `${credential.application_name} - Updated user: ${credUser.user_label}`,
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: {
        ...credUser.toJSON(),
        has_password: !!credUser.encrypted_password,
        encrypted_password: undefined,
      },
    });
  } catch (error) {
    logger.error('Update credential user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user',
    });
  }
};

/**
 * @desc    Delete credential user
 * @route   DELETE /api/credentials/:id/users/:userId
 * @access  Private
 */
const deleteCredentialUser = async (req, res) => {
  try {
    const credential = await Credential.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!credential) {
      return res.status(404).json({
        success: false,
        message: 'Credential not found',
      });
    }
    
    const credUser = await CredentialUser.findOne({
      where: { id: req.params.userId, credential_id: credential.id },
    });
    
    if (!credUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    const userLabel = credUser.user_label;
    await credUser.destroy();
    
    await logActivity({
      userId: req.userId,
      action: 'UPDATE',
      entityType: 'CREDENTIAL',
      entityId: credential.id,
      entityName: `${credential.application_name} - Deleted user: ${userLabel}`,
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    logger.error('Delete credential user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
    });
  }
};

/**
 * @desc    Delete credential
 * @route   DELETE /api/credentials/:id
 * @access  Private
 */
const deleteCredential = async (req, res) => {
  try {
    const credential = await Credential.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!credential) {
      return res.status(404).json({
        success: false,
        message: 'Credential not found',
      });
    }
    
    const name = credential.application_name;
    
    // Delete all users first
    await CredentialUser.destroy({
      where: { credential_id: credential.id },
    });
    
    await credential.destroy();
    
    await logActivity({
      userId: req.userId,
      action: 'DELETE',
      entityType: 'CREDENTIAL',
      entityName: name,
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'Credential deleted successfully',
    });
  } catch (error) {
    logger.error('Delete credential error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete credential',
    });
  }
};

/**
 * @desc    Toggle favorite
 * @route   PATCH /api/credentials/:id/favorite
 * @access  Private
 */
const toggleFavorite = async (req, res) => {
  try {
    const credential = await Credential.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!credential) {
      return res.status(404).json({
        success: false,
        message: 'Credential not found',
      });
    }
    
    await credential.update({ is_favorite: !credential.is_favorite });
    
    res.status(200).json({
      success: true,
      message: credential.is_favorite ? 'Added to favorites' : 'Removed from favorites',
      data: { is_favorite: credential.is_favorite },
    });
  } catch (error) {
    logger.error('Toggle favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle favorite',
    });
  }
};

/**
 * @desc    Upload application icon
 * @route   POST /api/credentials/:id/icon
 * @access  Private
 */
const uploadIcon = async (req, res) => {
  try {
    const credential = await Credential.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!credential) {
      // Delete uploaded file if credential not found
      if (req.file) {
        const fs = require('fs');
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({
        success: false,
        message: 'Credential not found',
      });
    }
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }
    
    // Delete old icon if exists
    if (credential.icon) {
      const fs = require('fs');
      const oldPath = `uploads/icons/${credential.icon}`;
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }
    
    // Update credential with new icon
    await credential.update({ icon: req.file.filename });
    
    await logActivity({
      userId: req.userId,
      action: 'UPDATE',
      entityType: 'CREDENTIAL',
      entityId: credential.id,
      entityName: `${credential.application_name} - Icon uploaded`,
      req,
    });
    
    res.status(200).json({
      success: true,
      message: 'Icon uploaded successfully',
      data: { icon: req.file.filename },
    });
  } catch (error) {
    logger.error('Upload icon error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload icon',
    });
  }
};

/**
 * @desc    Delete application icon
 * @route   DELETE /api/credentials/:id/icon
 * @access  Private
 */
const deleteIcon = async (req, res) => {
  try {
    const credential = await Credential.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });
    
    if (!credential) {
      return res.status(404).json({
        success: false,
        message: 'Credential not found',
      });
    }
    
    if (credential.icon) {
      const fs = require('fs');
      const iconPath = `uploads/icons/${credential.icon}`;
      if (fs.existsSync(iconPath)) {
        fs.unlinkSync(iconPath);
      }
      
      await credential.update({ icon: null });
    }
    
    res.status(200).json({
      success: true,
      message: 'Icon deleted successfully',
    });
  } catch (error) {
    logger.error('Delete icon error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete icon',
    });
  }
};

/**
 * @desc    Import credentials from Excel file
 * @route   POST /api/credentials/import
 * @access  Private
 */
const importFromExcel = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }

    const XLSX = require('xlsx');
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    if (!data || data.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Excel file is empty or has no valid data',
      });
    }

    const importedCredentials = [];
    const errors = [];

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const rowNum = i + 2; // Excel row number (1-indexed + header row)

      try {
        // Map Excel columns to credential fields
        // Expected columns: application_name, category, application_url, github_repo_link, 
        //                   environment, tags, notes, user_label, username_or_email, password, role
        
        const applicationName = row.application_name || row['Application Name'] || row.app_name || row.name;
        
        if (!applicationName) {
          errors.push(`Row ${rowNum}: Missing application name`);
          continue;
        }

        // Check if credential with same name already exists
        let credential = await Credential.findOne({
          where: { 
            application_name: applicationName,
            user_id: req.userId 
          },
        });

        if (!credential) {
          // Create new credential
          credential = await Credential.create({
            application_name: applicationName,
            category: row.category || row.Category || 'External',
            application_url: row.application_url || row['Application URL'] || row.url || null,
            github_repo_link: row.github_repo_link || row['GitHub Link'] || row.github || null,
            environment: row.environment || row.Environment || 'Production',
            tags: row.tags ? (typeof row.tags === 'string' ? row.tags.split(',').map(t => t.trim()) : []) : [],
            notes: row.notes || row.Notes || null,
            user_id: req.userId,
          });
        }

        // Add user credentials if username/password provided
        const username = row.username_or_email || row.username || row.email || row.Username || row.Email;
        const password = row.password || row.Password;
        const userLabel = row.user_label || row['User Label'] || row.label || 'Imported User';
        const role = row.role || row.Role || null;
        const userNotes = row.user_notes || row['User Notes'] || null;

        if (username || password) {
          await CredentialUser.create({
            credential_id: credential.id,
            user_label: userLabel,
            username_or_email: username || null,
            encrypted_password: password || null, // Setter will encrypt
            role: role,
            notes: userNotes,
            is_primary: false,
          });
        }

        importedCredentials.push({
          application_name: applicationName,
          user_label: userLabel,
        });

      } catch (rowError) {
        logger.error(`Import row ${rowNum} error:`, rowError);
        errors.push(`Row ${rowNum}: ${rowError.message}`);
      }
    }

    await logActivity({
      userId: req.userId,
      action: 'IMPORT',
      entityType: 'CREDENTIAL',
      entityId: null,
      entityName: `Imported ${importedCredentials.length} credentials from Excel`,
      req,
    });

    res.status(200).json({
      success: true,
      message: `Successfully imported ${importedCredentials.length} credentials`,
      data: {
        imported: importedCredentials.length,
        errors: errors.length,
        errorDetails: errors,
      },
    });

  } catch (error) {
    logger.error('Import from Excel error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to import credentials from Excel',
      error: error.message,
    });
  }
};

/**
 * @desc    Download Excel template for importing credentials
 * @route   GET /api/credentials/template
 * @access  Private
 */
const downloadTemplate = async (req, res) => {
  try {
    const XLSX = require('xlsx');
    
    // Create sample data
    const templateData = [
      {
        application_name: 'Example App 1',
        category: 'Internal',
        application_url: 'https://app1.example.com',
        github_repo_link: 'https://github.com/org/repo1',
        environment: 'Production',
        tags: 'web,frontend',
        notes: 'Main production app',
        user_label: 'Admin',
        username_or_email: 'admin@example.com',
        password: 'your_password_here',
        role: 'Administrator',
        user_notes: 'Primary admin account',
      },
      {
        application_name: 'Example App 1',
        category: 'Internal',
        application_url: 'https://app1.example.com',
        github_repo_link: 'https://github.com/org/repo1',
        environment: 'Production',
        tags: 'web,frontend',
        notes: 'Main production app',
        user_label: 'Developer',
        username_or_email: 'dev@example.com',
        password: 'dev_password',
        role: 'Developer',
        user_notes: 'Developer access',
      },
      {
        application_name: 'Example App 2',
        category: 'External',
        application_url: 'https://app2.example.com',
        github_repo_link: '',
        environment: 'Development',
        tags: 'api,backend',
        notes: 'Development API',
        user_label: 'API User',
        username_or_email: 'api@example.com',
        password: 'api_password',
        role: 'API Access',
        user_notes: '',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Credentials');

    // Set column widths
    worksheet['!cols'] = [
      { wch: 20 }, // application_name
      { wch: 12 }, // category
      { wch: 30 }, // application_url
      { wch: 30 }, // github_repo_link
      { wch: 12 }, // environment
      { wch: 20 }, // tags
      { wch: 25 }, // notes
      { wch: 15 }, // user_label
      { wch: 25 }, // username_or_email
      { wch: 20 }, // password
      { wch: 15 }, // role
      { wch: 20 }, // user_notes
    ];

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=credentials_import_template.xlsx');
    res.send(buffer);

  } catch (error) {
    logger.error('Download template error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate template',
    });
  }
};

module.exports = {
  getCredentials,
  getCredential,
  getPassword,
  createCredential,
  updateCredential,
  addCredentialUser,
  updateCredentialUser,
  deleteCredentialUser,
  deleteCredential,
  toggleFavorite,
  uploadIcon,
  deleteIcon,
  importFromExcel,
  downloadTemplate,
};
