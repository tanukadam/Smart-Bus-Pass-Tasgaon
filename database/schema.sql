-- ====================================================================
-- Smart Bus Pass Management & Real-Time Bus Tracking System
-- Specific to Tasgaon Taluka, Sangli District, Maharashtra, India
-- Database Schema (DDL)
-- ====================================================================

CREATE DATABASE IF NOT EXISTS smart_bus_pass_tasgaon
  CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;

USE smart_bus_pass_tasgaon;

-- 1. Villages Table (Tasgaon Taluka)
CREATE TABLE IF NOT EXISTS villages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    village_name VARCHAR(100) NOT NULL,
    taluka VARCHAR(50) NOT NULL DEFAULT 'Tasgaon',
    district VARCHAR(50) NOT NULL DEFAULT 'Sangli',
    pincode VARCHAR(10) NOT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_villages_name (village_name),
    INDEX idx_villages_taluka (taluka)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Bus Stops Table
CREATE TABLE IF NOT EXISTS bus_stops (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    stop_name VARCHAR(100) NOT NULL,
    village_id BIGINT NOT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    landmark VARCHAR(150),
    is_major_hub BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_stop_village FOREIGN KEY (village_id) REFERENCES villages(id) ON DELETE CASCADE,
    INDEX idx_stops_village (village_id),
    INDEX idx_stops_name (stop_name),
    INDEX idx_stops_hub (is_major_hub),
    INDEX idx_stops_coords (latitude, longitude)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Users Table (Passengers, Conductors, Admins)
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone_number VARCHAR(15) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ROLE_ADMIN', 'ROLE_PASSENGER', 'ROLE_CONDUCTOR') NOT NULL,
    aadhar_number VARCHAR(20) UNIQUE,
    address TEXT,
    village_id BIGINT,
    profile_photo_url VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_village FOREIGN KEY (village_id) REFERENCES villages(id) ON DELETE SET NULL,
    INDEX idx_users_role (role),
    INDEX idx_users_village (village_id),
    INDEX idx_users_active (is_active),
    INDEX idx_users_email (email),
    INDEX idx_users_phone (phone_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Routes Table
CREATE TABLE IF NOT EXISTS routes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    route_code VARCHAR(20) NOT NULL UNIQUE,
    route_name VARCHAR(150) NOT NULL,
    source_stop_id BIGINT NOT NULL,
    destination_stop_id BIGINT NOT NULL,
    total_distance_km DECIMAL(6, 2) NOT NULL,
    approx_duration_minutes INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_route_source FOREIGN KEY (source_stop_id) REFERENCES bus_stops(id),
    CONSTRAINT fk_route_dest FOREIGN KEY (destination_stop_id) REFERENCES bus_stops(id),
    INDEX idx_routes_source (source_stop_id),
    INDEX idx_routes_dest (destination_stop_id),
    INDEX idx_routes_code (route_code),
    INDEX idx_routes_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Route Intermediate Stops Table
CREATE TABLE IF NOT EXISTS route_stops (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    route_id BIGINT NOT NULL,
    stop_id BIGINT NOT NULL,
    stop_sequence INT NOT NULL,
    distance_from_source_km DECIMAL(6, 2) NOT NULL,
    standard_fare DECIMAL(6, 2) NOT NULL,
    CONSTRAINT fk_rs_route FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE,
    CONSTRAINT fk_rs_stop FOREIGN KEY (stop_id) REFERENCES bus_stops(id) ON DELETE CASCADE,
    UNIQUE KEY uq_route_sequence (route_id, stop_sequence),
    INDEX idx_rs_route (route_id),
    INDEX idx_rs_stop (stop_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Buses Table (Demo Fleet tagged clearly)
CREATE TABLE IF NOT EXISTS buses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bus_number VARCHAR(30) NOT NULL UNIQUE,
    bus_type ENUM('ORDINARY', 'SEMI_LUXURY', 'STUDENT_SPECIAL') NOT NULL DEFAULT 'ORDINARY',
    total_seats INT DEFAULT 50,
    current_route_id BIGINT,
    status ENUM('IN_TRANSIT', 'AT_DEPOT', 'MAINTENANCE', 'OFF_DUTY') DEFAULT 'AT_DEPOT',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_bus_route FOREIGN KEY (current_route_id) REFERENCES routes(id) ON DELETE SET NULL,
    INDEX idx_buses_number (bus_number),
    INDEX idx_buses_route (current_route_id),
    INDEX idx_buses_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Conductor Duty Assignments
CREATE TABLE IF NOT EXISTS conductor_assignments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    conductor_id BIGINT NOT NULL,
    bus_id BIGINT NOT NULL,
    route_id BIGINT NOT NULL,
    assigned_date DATE NOT NULL,
    shift ENUM('MORNING', 'EVENING', 'FULL_DAY') NOT NULL,
    status ENUM('ACTIVE', 'COMPLETED', 'CANCELLED') DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ca_conductor FOREIGN KEY (conductor_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_ca_bus FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
    CONSTRAINT fk_ca_route FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE,
    INDEX idx_ca_conductor (conductor_id),
    INDEX idx_ca_bus (bus_id),
    INDEX idx_ca_route (route_id),
    INDEX idx_ca_date_shift (assigned_date, shift),
    INDEX idx_ca_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Pass Types Table
CREATE TABLE IF NOT EXISTS pass_types (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    category ENUM('STUDENT', 'GENERAL', 'SENIOR_CITIZEN') NOT NULL,
    duration ENUM('MONTHLY', 'QUARTERLY', 'ACADEMIC_YEAR') NOT NULL,
    discount_percentage DECIMAL(5, 2) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_pt_category_duration (category, duration),
    INDEX idx_pt_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8.1 Pass ID Sequence Table for Atomic Concurrency-Safe Generation
CREATE TABLE IF NOT EXISTS pass_id_sequence (
    sequence_year INT PRIMARY KEY,
    last_sequence BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Pass Applications Table
CREATE TABLE IF NOT EXISTS pass_applications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_number VARCHAR(30) NOT NULL UNIQUE,
    pass_id VARCHAR(30) UNIQUE,
    passenger_id BIGINT NOT NULL,
    pass_type_id BIGINT NOT NULL,
    source_stop_id BIGINT NOT NULL,
    destination_stop_id BIGINT NOT NULL,
    route_id BIGINT NOT NULL,
    institution_name VARCHAR(150),
    student_id_number VARCHAR(50),
    status VARCHAR(40) NOT NULL DEFAULT 'PENDING_PAYMENT',
    payment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    calculated_fare DECIMAL(8, 2) NOT NULL,
    admin_remarks TEXT,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_by BIGINT,
    reviewed_at TIMESTAMP NULL,
    CONSTRAINT fk_pa_passenger FOREIGN KEY (passenger_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_pa_passtype FOREIGN KEY (pass_type_id) REFERENCES pass_types(id),
    CONSTRAINT fk_pa_source FOREIGN KEY (source_stop_id) REFERENCES bus_stops(id),
    CONSTRAINT fk_pa_dest FOREIGN KEY (destination_stop_id) REFERENCES bus_stops(id),
    CONSTRAINT fk_pa_route FOREIGN KEY (route_id) REFERENCES routes(id),
    CONSTRAINT fk_pa_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_pa_pass_id (pass_id)
);

-- 10. Application Documents Table
CREATE TABLE IF NOT EXISTS application_documents (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_id BIGINT NOT NULL,
    document_type ENUM('AADHAR_CARD', 'BONAFIDE_CERTIFICATE', 'STUDENT_ID', 'PASSPORT_PHOTO', 'ADDRESS_PROOF') NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    original_file_name VARCHAR(150) NOT NULL,
    status ENUM('PENDING', 'VERIFIED', 'REJECTED') DEFAULT 'PENDING',
    rejection_reason VARCHAR(255),
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_doc_application FOREIGN KEY (application_id) REFERENCES pass_applications(id) ON DELETE CASCADE
);

-- 11. Payments Table
CREATE TABLE IF NOT EXISTS payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    transaction_reference VARCHAR(60) NOT NULL UNIQUE,
    application_id BIGINT NOT NULL,
    amount DECIMAL(8, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    payment_gateway VARCHAR(50) DEFAULT 'DEMO_GATEWAY',
    payment_mode ENUM('DEMO', 'ONLINE') NOT NULL DEFAULT 'DEMO',
    payment_method ENUM('UPI', 'DEBIT_CARD', 'CREDIT_CARD', 'NET_BANKING') NOT NULL,
    payment_status ENUM('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
    gateway_order_id VARCHAR(100),
    gateway_payment_id VARCHAR(100),
    gateway_signature VARCHAR(255),
    failure_reason VARCHAR(255),
    payment_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_pay_application FOREIGN KEY (application_id) REFERENCES pass_applications(id) ON DELETE CASCADE,
    INDEX idx_payments_order (gateway_order_id),
    INDEX idx_payments_status (payment_status)
);

-- 12. Digital Passes Table
CREATE TABLE IF NOT EXISTS digital_passes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    pass_number VARCHAR(30) NOT NULL UNIQUE,
    application_id BIGINT NOT NULL,
    passenger_id BIGINT NOT NULL,
    route_id BIGINT NOT NULL,
    source_stop_id BIGINT NOT NULL,
    destination_stop_id BIGINT NOT NULL,
    start_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    qr_payload_hash TEXT NOT NULL,
    qr_image_url VARCHAR(255) NOT NULL,
    status ENUM('ACTIVE', 'EXPIRED', 'SUSPENDED', 'RENEWED') DEFAULT 'ACTIVE',
    issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_dp_application FOREIGN KEY (application_id) REFERENCES pass_applications(id) ON DELETE CASCADE,
    CONSTRAINT fk_dp_passenger FOREIGN KEY (passenger_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_dp_route FOREIGN KEY (route_id) REFERENCES routes(id),
    CONSTRAINT fk_dp_source FOREIGN KEY (source_stop_id) REFERENCES bus_stops(id),
    CONSTRAINT fk_dp_dest FOREIGN KEY (destination_stop_id) REFERENCES bus_stops(id)
);

-- 13. Pass Verification Logs (Scanned by Conductor)
CREATE TABLE IF NOT EXISTS pass_verifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    pass_id BIGINT NOT NULL,
    conductor_id BIGINT NOT NULL,
    bus_id BIGINT NOT NULL,
    verification_result ENUM('VALID', 'EXPIRED', 'ROUTE_MISMATCH', 'INVALID_PASS') NOT NULL,
    scan_latitude DECIMAL(10, 7),
    scan_longitude DECIMAL(10, 7),
    scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    remarks VARCHAR(255),
    CONSTRAINT fk_pv_pass FOREIGN KEY (pass_id) REFERENCES digital_passes(id) ON DELETE CASCADE,
    CONSTRAINT fk_pv_conductor FOREIGN KEY (conductor_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_pv_bus FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE
);

-- 14. Bus Real-Time Locations
CREATE TABLE IF NOT EXISTS bus_locations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bus_id BIGINT NOT NULL UNIQUE,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    speed_kmph DECIMAL(5, 2) DEFAULT 0.0,
    heading DECIMAL(5, 2) DEFAULT 0.0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_bl_bus FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE
);

-- 15. Complaints / Grievances Table
CREATE TABLE IF NOT EXISTS complaints (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    category VARCHAR(50) NOT NULL,
    subject VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('OPEN', 'INVESTIGATING', 'RESOLVED') DEFAULT 'OPEN',
    resolution_note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    CONSTRAINT fk_comp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 16. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('INFO', 'SUCCESS', 'WARNING') DEFAULT 'INFO',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
