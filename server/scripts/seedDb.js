/**
 * Database Seed Script
 * Run this to populate database with sample data
 */

require('dotenv').config({ path: '../.env' });
const { sequelize } = require('../config/db');
const { User, Credential, Hosting, Domain, DomainMapping } = require('../models');
const bcrypt = require('bcryptjs');

const seedDatabase = async () => {
  try {
    console.log('🌱 Seeding database...');
    
    await sequelize.authenticate();
    console.log('✅ Database connection established');
    
    // Create admin user with PIN 123456
    const pinHash = await bcrypt.hash('123456', 12);
    const [user] = await User.findOrCreate({
      where: { username: 'admin' },
      defaults: {
        pin_hash: pinHash,
        settings: {
          darkMode: true,
          autoLockMinutes: 30,
          clipboardClearSeconds: 30,
        },
      },
    });
    
    console.log('✅ Admin user created (PIN: 123456)');
    
    // Sample credentials
    const credentials = await Credential.bulkCreate([
      {
        application_name: 'AWS Console',
        category: 'External',
        application_url: 'https://console.aws.amazon.com',
        username_or_email: 'admin@company.com',
        github_repo_link: null,
        environment: 'Production',
        tags: ['cloud', 'infrastructure'],
        notes: 'Main AWS account for production workloads',
        is_favorite: true,
        user_id: user.id,
      },
      {
        application_name: 'Company Dashboard',
        category: 'Internal',
        application_url: 'https://dashboard.company.com',
        username_or_email: 'admin',
        github_repo_link: 'https://github.com/company/dashboard',
        environment: 'Production',
        tags: ['internal', 'dashboard'],
        notes: 'Internal company dashboard',
        is_favorite: false,
        user_id: user.id,
      },
      {
        application_name: 'Staging API',
        category: 'Internal',
        application_url: 'https://api-staging.company.com',
        username_or_email: 'developer',
        github_repo_link: 'https://github.com/company/api',
        environment: 'Staging',
        tags: ['api', 'staging'],
        notes: 'Staging environment for API testing',
        is_favorite: false,
        user_id: user.id,
      },
    ]);
    
    console.log('✅ Sample credentials created');
    
    // Sample hosting
    const hostings = await Hosting.bulkCreate([
      {
        hosting_provider: 'AWS',
        server_name: 'Production Server',
        server_url_or_ip: 'ec2-123-45-67-89.compute-1.amazonaws.com',
        server_type: 'Cloud',
        total_space_gb: 100,
        used_space_gb: 45.5,
        bandwidth: 'Unlimited',
        monthly_cost: 150.00,
        currency: 'USD',
        expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        status: 'Active',
        login_url: 'https://console.aws.amazon.com',
        notes: 'Primary production server',
        user_id: user.id,
      },
      {
        hosting_provider: 'DigitalOcean',
        server_name: 'Staging Droplet',
        server_url_or_ip: '165.232.123.45',
        server_type: 'VPS',
        total_space_gb: 50,
        used_space_gb: 12.3,
        bandwidth: '2TB',
        monthly_cost: 24.00,
        currency: 'USD',
        expiry_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: 'Active',
        login_url: 'https://cloud.digitalocean.com',
        notes: 'Staging environment',
        user_id: user.id,
      },
    ]);
    
    console.log('✅ Sample hosting entries created');
    
    // Sample domains
    const domains = await Domain.bulkCreate([
      {
        domain_name: 'company.com',
        registrar: 'GoDaddy',
        registration_date: new Date('2020-01-15'),
        expiry_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
        auto_renew: true,
        dns_provider: 'Cloudflare',
        nameservers: ['ns1.cloudflare.com', 'ns2.cloudflare.com'],
        linked_server_id: hostings[0].id,
        status: 'Active',
        privacy_protection: true,
        yearly_cost: 15.99,
        currency: 'USD',
        notes: 'Main company domain',
        user_id: user.id,
      },
      {
        domain_name: 'company-staging.com',
        registrar: 'Namecheap',
        registration_date: new Date('2022-06-01'),
        expiry_date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        auto_renew: false,
        dns_provider: 'Namecheap',
        nameservers: [],
        linked_server_id: hostings[1].id,
        status: 'Active',
        privacy_protection: false,
        yearly_cost: 12.99,
        currency: 'USD',
        notes: 'Staging domain',
        user_id: user.id,
      },
    ]);
    
    console.log('✅ Sample domains created');
    
    // Sample domain mappings
    await DomainMapping.bulkCreate([
      {
        credential_id: credentials[0].id,
        application_name: 'Company Dashboard',
        primary_domain_id: domains[0].id,
        primary_domain: 'dashboard.company.com',
        secondary_domains: ['app.company.com'],
        hosting_id: hostings[0].id,
        server_pointed_to: 'ec2-123-45-67-89.compute-1.amazonaws.com',
        ssl_status: 'Active',
        ssl_provider: 'Let\'s Encrypt',
        ssl_expiry_date: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        redirection_type: '301',
        cdn_enabled: true,
        cdn_provider: 'Cloudflare',
        notes: 'Main dashboard domain mapping',
        user_id: user.id,
      },
      {
        credential_id: credentials[2].id,
        application_name: 'Staging API',
        primary_domain_id: domains[1].id,
        primary_domain: 'api.company-staging.com',
        secondary_domains: [],
        hosting_id: hostings[1].id,
        server_pointed_to: '165.232.123.45',
        ssl_status: 'Active',
        ssl_provider: 'Let\'s Encrypt',
        ssl_expiry_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        redirection_type: 'None',
        cdn_enabled: false,
        cdn_provider: null,
        notes: 'Staging API domain',
        user_id: user.id,
      },
    ]);
    
    console.log('✅ Sample domain mappings created');
    console.log('\n🎉 Database seeded successfully!');
    console.log('📝 Login PIN: 123456');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    process.exit(1);
  }
};

seedDatabase();








