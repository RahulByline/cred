const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const { encrypt, decrypt } = require('../utils/encrypt');

const Hosting = sequelize.define('Hosting', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  hosting_provider: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  server_name: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  server_url_or_ip: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  server_type: {
    type: DataTypes.ENUM('Shared', 'VPS', 'Dedicated', 'Cloud', 'Other'),
    defaultValue: 'Cloud',
  },
  total_space_gb: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  used_space_gb: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0,
  },
  bandwidth: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  monthly_cost: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  currency: {
    type: DataTypes.STRING(3),
    defaultValue: 'USD',
  },
  expiry_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('Active', 'Inactive', 'Expired', 'Pending'),
    defaultValue: 'Active',
  },
  login_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  login_username: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Username/email for hosting panel login',
  },
  login_password: {
    type: DataTypes.TEXT,
    allowNull: true,
    set(value) {
      if (value) {
        this.setDataValue('login_password', encrypt(value));
      } else {
        this.setDataValue('login_password', null);
      }
    },
  },
  ssh_username: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  ssh_password: {
    type: DataTypes.TEXT,
    allowNull: true,
    set(value) {
      if (value) {
        this.setDataValue('ssh_password', encrypt(value));
      } else {
        this.setDataValue('ssh_password', null);
      }
    },
  },
  ssh_port: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 22,
  },
  ftp_username: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  ftp_password: {
    type: DataTypes.TEXT,
    allowNull: true,
    set(value) {
      if (value) {
        this.setDataValue('ftp_password', encrypt(value));
      } else {
        this.setDataValue('ftp_password', null);
      }
    },
  },
  database_host: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  database_username: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  database_password: {
    type: DataTypes.TEXT,
    allowNull: true,
    set(value) {
      if (value) {
        this.setDataValue('database_password', encrypt(value));
      } else {
        this.setDataValue('database_password', null);
      }
    },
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
  tableName: 'hosting',
  timestamps: true,
  indexes: [
    { fields: ['hosting_provider'] },
    { fields: ['status'] },
    { fields: ['expiry_date'] },
    { fields: ['user_id'] },
  ],
  getterMethods: {
    remaining_space_gb() {
      const total = parseFloat(this.total_space_gb) || 0;
      const used = parseFloat(this.used_space_gb) || 0;
      return Math.max(0, total - used).toFixed(2);
    },
    usage_percentage() {
      const total = parseFloat(this.total_space_gb) || 0;
      const used = parseFloat(this.used_space_gb) || 0;
      if (total === 0) return 0;
      return Math.round((used / total) * 100);
    },
  },
});

module.exports = Hosting;

