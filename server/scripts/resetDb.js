/**
 * Database Reset Script
 * Run this to drop all tables and recreate them fresh
 * Usage: node scripts/resetDb.js
 */

require('dotenv').config();
const { sequelize } = require('../config/db');
require('../models');

const resetDatabase = async () => {
  try {
    console.log('🔄 Resetting database...');
    
    await sequelize.authenticate();
    console.log('✅ Database connection established');
    
    // Drop all tables and recreate
    console.log('⚠️  Dropping all tables...');
    await sequelize.sync({ force: true });
    
    console.log('✅ All tables recreated successfully!');
    console.log('\n📝 You can now start the server with: npm run dev');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database reset failed:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  }
};

resetDatabase();








