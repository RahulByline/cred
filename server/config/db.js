const { Sequelize } = require('sequelize');
const config = require('./env');
const logger = require('../utils/logger');

const sequelize = new Sequelize(
  config.db.name,
  config.db.user,
  config.db.password,
  {
    host: config.db.host,
    port: config.db.port,
    dialect: 'mysql',
    logging: config.nodeEnv === 'development' ? (msg) => logger.debug(msg) : false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    define: {
      timestamps: true,
      underscored: true,
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
    },
    dialectOptions: {
      charset: 'utf8mb4',
    },
  }
);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    logger.info('✅ MySQL Database connected successfully');
    
    // Sync models in development
    if (config.nodeEnv === 'development') {
      try {
        await sequelize.sync({ alter: true });
        logger.info('✅ Database models synchronized');
      } catch (syncError) {
        logger.error('❌ Database sync failed:', syncError.message);
        logger.error('Full error:', syncError);
        logger.info('💡 Try dropping all tables and restarting, or run with force sync');
        throw syncError;
      }
    }
  } catch (error) {
    logger.error('❌ Database connection failed:', error.message);
    if (error.original) {
      logger.error('Original error:', error.original.message);
    }
    process.exit(1);
  }
};

module.exports = { sequelize, connectDB };

