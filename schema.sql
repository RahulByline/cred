-- Byline Credentials Application - MySQL Schema
-- Run this to manually create the database structure
-- Compatible with MySQL 5.7 and 8.0+

CREATE DATABASE IF NOT EXISTS byline_credentials;
USE byline_credentials;

-- Users table
CREATE TABLE users (
    id CHAR(36) PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE DEFAULT 'admin',
    pin_hash VARCHAR(255) NOT NULL,
    failed_attempts INT DEFAULT 0,
    locked_until DATETIME NULL,
    last_login DATETIME NULL,
    last_activity DATETIME NULL,
    settings JSON NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Credentials table
CREATE TABLE credentials (
    id CHAR(36) PRIMARY KEY,
    application_name VARCHAR(100) NOT NULL,
    category ENUM('Internal', 'External') DEFAULT 'External',
    application_url VARCHAR(500) NULL,
    username_or_email VARCHAR(255) NULL,
    encrypted_password TEXT NULL,
    github_repo_link VARCHAR(500) NULL,
    environment ENUM('Production', 'Staging', 'Development') DEFAULT 'Production',
    tags JSON NULL,
    notes TEXT NULL,
    is_favorite TINYINT(1) DEFAULT 0,
    user_id CHAR(36) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_credentials_application_name (application_name),
    INDEX idx_credentials_category (category),
    INDEX idx_credentials_environment (environment),
    INDEX idx_credentials_user_id (user_id)
);

-- Hosting table
CREATE TABLE hosting (
    id CHAR(36) PRIMARY KEY,
    hosting_provider VARCHAR(100) NOT NULL,
    server_name VARCHAR(100) NULL,
    server_url_or_ip VARCHAR(255) NULL,
    server_type ENUM('Shared', 'VPS', 'Dedicated', 'Cloud', 'Other') DEFAULT 'Cloud',
    total_space_gb DECIMAL(10, 2) NULL,
    used_space_gb DECIMAL(10, 2) DEFAULT 0,
    bandwidth VARCHAR(50) NULL,
    monthly_cost DECIMAL(10, 2) NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    expiry_date DATE NULL,
    status ENUM('Active', 'Inactive', 'Expired', 'Pending') DEFAULT 'Active',
    login_url VARCHAR(500) NULL,
    notes TEXT NULL,
    user_id CHAR(36) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_hosting_provider (hosting_provider),
    INDEX idx_hosting_status (status),
    INDEX idx_hosting_expiry (expiry_date),
    INDEX idx_hosting_user_id (user_id)
);

-- Domains table
CREATE TABLE domains (
    id CHAR(36) PRIMARY KEY,
    domain_name VARCHAR(255) NOT NULL UNIQUE,
    registrar VARCHAR(100) NULL,
    registration_date DATE NULL,
    expiry_date DATE NULL,
    auto_renew TINYINT(1) DEFAULT 0,
    dns_provider VARCHAR(100) NULL,
    nameservers JSON NULL,
    linked_server_id CHAR(36) NULL,
    status ENUM('Active', 'Expired', 'Pending', 'Transferring', 'Suspended') DEFAULT 'Active',
    privacy_protection TINYINT(1) DEFAULT 0,
    yearly_cost DECIMAL(10, 2) NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    notes TEXT NULL,
    user_id CHAR(36) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (linked_server_id) REFERENCES hosting(id) ON DELETE SET NULL,
    INDEX idx_domains_name (domain_name),
    INDEX idx_domains_status (status),
    INDEX idx_domains_expiry (expiry_date),
    INDEX idx_domains_registrar (registrar),
    INDEX idx_domains_user_id (user_id)
);

-- Domain Mappings table
CREATE TABLE domain_mappings (
    id CHAR(36) PRIMARY KEY,
    credential_id CHAR(36) NULL,
    application_name VARCHAR(100) NOT NULL,
    primary_domain_id CHAR(36) NULL,
    primary_domain VARCHAR(255) NOT NULL,
    secondary_domains JSON NULL,
    hosting_id CHAR(36) NULL,
    server_pointed_to VARCHAR(255) NULL,
    ssl_status ENUM('Active', 'Expired', 'Pending', 'None') DEFAULT 'None',
    ssl_provider VARCHAR(100) NULL,
    ssl_expiry_date DATE NULL,
    redirection_type ENUM('None', '301', '302', 'Proxy') DEFAULT 'None',
    cdn_enabled TINYINT(1) DEFAULT 0,
    cdn_provider VARCHAR(100) NULL,
    notes TEXT NULL,
    user_id CHAR(36) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (credential_id) REFERENCES credentials(id) ON DELETE SET NULL,
    FOREIGN KEY (primary_domain_id) REFERENCES domains(id) ON DELETE SET NULL,
    FOREIGN KEY (hosting_id) REFERENCES hosting(id) ON DELETE SET NULL,
    INDEX idx_mappings_app_name (application_name),
    INDEX idx_mappings_primary_domain (primary_domain),
    INDEX idx_mappings_ssl_status (ssl_status),
    INDEX idx_mappings_user_id (user_id)
);

-- Activity Logs table
CREATE TABLE activity_logs (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    action ENUM('LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'CREATE', 'UPDATE', 'DELETE', 'VIEW', 'COPY_PASSWORD', 'EXPORT', 'SETTINGS_CHANGED') NOT NULL,
    entity_type ENUM('USER', 'CREDENTIAL', 'HOSTING', 'DOMAIN', 'DOMAIN_MAPPING', 'SYSTEM') NULL,
    entity_id CHAR(36) NULL,
    entity_name VARCHAR(255) NULL,
    details JSON NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_activity_user_id (user_id),
    INDEX idx_activity_action (action),
    INDEX idx_activity_entity_type (entity_type),
    INDEX idx_activity_created_at (created_at)
);

-- View for remaining storage space (calculated)
CREATE VIEW hosting_storage_view AS
SELECT 
    id,
    hosting_provider,
    server_name,
    total_space_gb,
    used_space_gb,
    GREATEST(0, COALESCE(total_space_gb, 0) - COALESCE(used_space_gb, 0)) AS remaining_space_gb,
    CASE 
        WHEN total_space_gb > 0 THEN ROUND((used_space_gb / total_space_gb) * 100, 2)
        ELSE 0 
    END AS usage_percentage
FROM hosting;
