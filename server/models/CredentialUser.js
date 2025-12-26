const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const { encrypt, decrypt } = require('../utils/encrypt');

const CredentialUser = sequelize.define('CredentialUser', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  credential_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'credentials',
      key: 'id',
    },
  },
  user_label: {
    type: DataTypes.STRING(100),
    allowNull: false,
    defaultValue: 'Default User',
    comment: 'Label for this user (e.g., Admin, Developer, Read-only)',
  },
  username_or_email: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  encrypted_password: {
    type: DataTypes.TEXT,
    allowNull: true,
    set(value) {
      if (value) {
        console.log(`[CredentialUser] Setter called with value length: ${value.length}`);
        const encrypted = encrypt(value);
        console.log(`[CredentialUser] Encrypted result: ${encrypted ? 'SUCCESS' : 'NULL'}`);
        this.setDataValue('encrypted_password', encrypted);
      } else {
        console.log(`[CredentialUser] Setter called with empty value`);
        this.setDataValue('encrypted_password', null);
      }
    },
  },
  role: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'Role or access level of this user',
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  is_primary: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'credential_users',
  timestamps: true,
  indexes: [
    { fields: ['credential_id'] },
    { fields: ['user_label'] },
  ],
});

module.exports = CredentialUser;

