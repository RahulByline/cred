const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const ActivityLog = sequelize.define('ActivityLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  action: {
    type: DataTypes.ENUM(
      'LOGIN',
      'LOGOUT',
      'LOGIN_FAILED',
      'CREATE',
      'UPDATE',
      'DELETE',
      'VIEW',
      'COPY_PASSWORD',
      'EXPORT',
      'SETTINGS_CHANGED'
    ),
    allowNull: false,
  },
  entity_type: {
    type: DataTypes.ENUM('USER', 'CREDENTIAL', 'HOSTING', 'DOMAIN', 'DOMAIN_MAPPING', 'SYSTEM'),
    allowNull: true,
  },
  entity_id: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  entity_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  details: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  ip_address: {
    type: DataTypes.STRING(45),
    allowNull: true,
  },
  user_agent: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'activity_logs',
  timestamps: true,
  updatedAt: false,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['action'] },
    { fields: ['entity_type'] },
    { fields: ['created_at'] },
  ],
});

module.exports = ActivityLog;








