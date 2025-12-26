/**
 * Database Sync Script
 * Run this to create/sync all database tables
 */

require('dotenv').config({ path: '../.env' });
const { sequelize } = require('../config/db');
require('../models');

const syncDatabase = async () => {
  try {
    console.log('🔄 Syncing database...');
    
    await sequelize.authenticate();
    console.log('✅ Database connection established');
    
    // Force sync will drop existing tables and recreate them
    // Use { alter: true } for non-destructive updates
    await sequelize.sync({ force: process.argv.includes('--force') });
    
    console.log('✅ Database synchronized successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database sync failed:', error);
    process.exit(1);
  }
};

syncDatabase();








