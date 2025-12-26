const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const DomainMapping = sequelize.define('DomainMapping', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  credential_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'credentials',
      key: 'id',
    },
  },
  application_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  primary_domain_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'domains',
      key: 'id',
    },
  },
  primary_domain: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  secondary_domains: {
    type: DataTypes.JSON,
    defaultValue: [],
  },
  hosting_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'hosting',
      key: 'id',
    },
  },
  server_pointed_to: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  ssl_status: {
    type: DataTypes.ENUM('Active', 'Expired', 'Pending', 'None'),
    defaultValue: 'None',
  },
  ssl_provider: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  ssl_expiry_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  redirection_type: {
    type: DataTypes.ENUM('None', '301', '302', 'Proxy'),
    defaultValue: 'None',
  },
  cdn_enabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  cdn_provider: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
    },
  },
}, {
  tableName: 'domain_mappings',
  timestamps: true,
  indexes: [
    { fields: ['application_name'] },
    { fields: ['primary_domain'] },
    { fields: ['ssl_status'] },
    { fields: ['user_id'] },
  ],
});

module.exports = DomainMapping;








