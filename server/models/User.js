const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  username: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    defaultValue: 'admin',
  },
  pin_hash: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  failed_attempts: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  locked_until: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  last_login: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  last_activity: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  settings: {
    type: DataTypes.JSON,
    defaultValue: {
      darkMode: true,
      autoLockMinutes: 30,
      clipboardClearSeconds: 30,
    },
  },
}, {
  tableName: 'users',
  timestamps: true,
  hooks: {
    beforeCreate: async (user) => {
      if (user.pin_hash && !user.pin_hash.startsWith('$2')) {
        user.pin_hash = await bcrypt.hash(user.pin_hash, 12);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('pin_hash') && !user.pin_hash.startsWith('$2')) {
        user.pin_hash = await bcrypt.hash(user.pin_hash, 12);
      }
    },
  },
});

// Instance method to verify PIN
User.prototype.verifyPin = async function(pin) {
  return await bcrypt.compare(pin, this.pin_hash);
};

// Instance method to check if account is locked
User.prototype.isLocked = function() {
  if (!this.locked_until) return false;
  return new Date() < new Date(this.locked_until);
};

module.exports = User;








