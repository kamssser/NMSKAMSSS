-- Create Database
CREATE DATABASE IF NOT EXISTS nms_db;
USE nms_db;

-- Table for OLTs
CREATE TABLE IF NOT EXISTS olts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    ip_address VARCHAR(50) NOT NULL,
    type VARCHAR(100),
    snmp_community VARCHAR(255),
    snmp_version VARCHAR(10) DEFAULT '2',
    snmp_port INT DEFAULT 161,
    telnet_username VARCHAR(100),
    telnet_password VARCHAR(255),
    telnet_port INT DEFAULT 23,
    
    -- Monitoring Fields
    software_version VARCHAR(100),
    hardware_version VARCHAR(100),
    temperature INT,
    onu_count INT,
    uptime VARCHAR(255),
    
    -- Provisioning Fields
    default_download_profile VARCHAR(255),
    default_upload_profile VARCHAR(255),
    default_vlan_id VARCHAR(50),
    default_vlan VARCHAR(255),
    vlan_mode VARCHAR(20),
    
    status VARCHAR(20) DEFAULT 'Unknown',
    last_checked TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Table for Mikrotiks
CREATE TABLE IF NOT EXISTS mikrotiks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    ip_address VARCHAR(50) NOT NULL,
    api_port INT DEFAULT 8728,
    username VARCHAR(100),
    password VARCHAR(255),
    status VARCHAR(20) DEFAULT 'Unknown',
    last_checked TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
