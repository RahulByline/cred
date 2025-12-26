const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const { encrypt, decrypt } = require('../utils/encrypt');

const Domain = sequelize.define('Domain', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  domain_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
  },
  registrar: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  registrar_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'Login URL for domain registrar',
  },
  registrar_username: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Username/email for registrar login',
  },
  registrar_password: {
    type: DataTypes.TEXT,
    allowNull: true,
    set(value) {
      if (value) {
        this.setDataValue('registrar_password', encrypt(value));
      } else {
        this.setDataValue('registrar_password', null);
      }
    },
  },
  registration_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  expiry_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  auto_renew: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  dns_provider: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  dns_login_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'Login URL for DNS provider (if different from registrar)',
  },
  dns_username: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  dns_password: {
    type: DataTypes.TEXT,
    allowNull: true,
    set(value) {
      if (value) {
        this.setDataValue('dns_password', encrypt(value));
      } else {
        this.setDataValue('dns_password', null);
      }
    },
  },
  nameservers: {
    type: DataTypes.JSON,
    defaultValue: [],
  },
  linked_server_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'hosting',
      key: 'id',
    },
  },
  status: {
    type: DataTypes.ENUM('Active', 'Expired', 'Pending', 'Transferring', 'Suspended'),
    defaultValue: 'Active',
  },
  privacy_protection: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  yearly_cost: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  currency: {
    type: DataTypes.STRING(3),
    defaultValue: 'USD',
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
  tableName: 'domains',
  timestamps: true,
  indexes: [
    { fields: ['domain_name'] },
    { fields: ['status'] },
    { fields: ['expiry_date'] },
    { fields: ['registrar'] },
    { fields: ['user_id'] },
  ],
});

module.exports = Domain;

