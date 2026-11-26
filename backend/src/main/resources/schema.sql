-- Create villages table if missing
CREATE TABLE IF NOT EXISTS villages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    village_name VARCHAR(100) NOT NULL,
    taluka VARCHAR(50) NOT NULL DEFAULT 'Tasgaon',
    district VARCHAR(50) NOT NULL DEFAULT 'Sangli',
    pincode VARCHAR(10) NOT NULL DEFAULT '000000',
    latitude DECIMAL(10,7) NOT NULL DEFAULT 17.0345000,
    longitude DECIMAL(10,7) NOT NULL DEFAULT 74.6012000,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_village_name (village_name)
);
