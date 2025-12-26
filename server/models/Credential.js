const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Credential = sequelize.define('Credential', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  application_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  category: {
    type: DataTypes.ENUM('Internal', 'External'),
    defaultValue: 'External',
  },
  application_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  github_repo_link: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  environment: {
    type: DataTypes.ENUM('Production', 'Staging', 'Development'),
    defaultValue: 'Production',
  },
  tags: {
    type: DataTypes.JSON,
    defaultValue: [],
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  is_favorite: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  icon: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Path to the application icon image',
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
  tableName: 'credentials',
  timestamps: true,
  indexes: [
    { fields: ['application_name'] },
    { fields: ['category'] },
    { fields: ['environment'] },
    { fields: ['user_id'] },
  ],
});

module.exports = Credential;
