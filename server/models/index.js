const User = require('./User');
const Credential = require('./Credential');
const CredentialUser = require('./CredentialUser');
const Hosting = require('./Hosting');
const Domain = require('./Domain');
const DomainMapping = require('./DomainMapping');
const ActivityLog = require('./ActivityLog');

// Define Associations

// User -> Credentials (One-to-Many)
User.hasMany(Credential, { foreignKey: 'user_id', as: 'credentials' });
Credential.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Credential -> CredentialUsers (One-to-Many)
Credential.hasMany(CredentialUser, { foreignKey: 'credential_id', as: 'users', onDelete: 'CASCADE' });
CredentialUser.belongsTo(Credential, { foreignKey: 'credential_id', as: 'credential' });

// User -> Hosting (One-to-Many)
User.hasMany(Hosting, { foreignKey: 'user_id', as: 'hostings' });
Hosting.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User -> Domains (One-to-Many)
User.hasMany(Domain, { foreignKey: 'user_id', as: 'domains' });
Domain.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User -> DomainMappings (One-to-Many)
User.hasMany(DomainMapping, { foreignKey: 'user_id', as: 'domainMappings' });
DomainMapping.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User -> ActivityLogs (One-to-Many)
User.hasMany(ActivityLog, { foreignKey: 'user_id', as: 'activityLogs' });
ActivityLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Hosting -> Domains (One-to-Many)
Hosting.hasMany(Domain, { foreignKey: 'linked_server_id', as: 'domains' });
Domain.belongsTo(Hosting, { foreignKey: 'linked_server_id', as: 'linkedServer' });

// Domain -> DomainMapping (Primary Domain)
Domain.hasMany(DomainMapping, { foreignKey: 'primary_domain_id', as: 'mappings' });
DomainMapping.belongsTo(Domain, { foreignKey: 'primary_domain_id', as: 'primaryDomainRef' });

// Credential -> DomainMapping
Credential.hasMany(DomainMapping, { foreignKey: 'credential_id', as: 'domainMappings' });
DomainMapping.belongsTo(Credential, { foreignKey: 'credential_id', as: 'credential' });

// Hosting -> DomainMapping
Hosting.hasMany(DomainMapping, { foreignKey: 'hosting_id', as: 'domainMappings' });
DomainMapping.belongsTo(Hosting, { foreignKey: 'hosting_id', as: 'hosting' });

module.exports = {
  User,
  Credential,
  CredentialUser,
  Hosting,
  Domain,
  DomainMapping,
  ActivityLog,
};

