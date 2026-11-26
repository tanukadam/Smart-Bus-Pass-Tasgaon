-- =============================================================================
-- Smart Bus Pass Management & Real-Time Bus Tracking System
-- Location: Tasgaon Taluka, Maharashtra, India
-- Database: smart_bus_pass_tasgaon
-- Version: 2.0 (Complete Schema)
-- NOTE: All sample data is clearly marked as DEMO. Not real MSRTC data.
-- =============================================================================

DROP DATABASE IF EXISTS smart_bus_pass_tasgaon;
CREATE DATABASE smart_bus_pass_tasgaon
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE smart_bus_pass_tasgaon;

-- =============================================================================
-- TABLE 1: villages
-- =============================================================================
CREATE TABLE villages (
    village_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    village_name VARCHAR(100) NOT NULL,
    taluka       VARCHAR(100) NOT NULL DEFAULT 'Tasgaon',
    status       ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    INDEX idx_village_name   (village_name),
    INDEX idx_village_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='All villages within Tasgaon Taluka covered by the bus system';

-- =============================================================================
-- TABLE 2: users
-- =============================================================================
CREATE TABLE users (
    id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(150)  NOT NULL,
    email      VARCHAR(255)  NOT NULL,
    mobile     VARCHAR(15)   NOT NULL,
    password   VARCHAR(255)  NOT NULL COMMENT 'BCrypt hashed password',
    role       ENUM('ADMIN', 'PASSENGER', 'CONDUCTOR') NOT NULL,
    status     ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    created_at DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_users_email  (email),
    UNIQUE KEY uq_users_mobile (mobile),
    INDEX idx_users_role   (role),
    INDEX idx_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Central user table for all roles';

-- =============================================================================
-- TABLE 3: passengers
-- =============================================================================
CREATE TABLE passengers (
    passenger_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT UNSIGNED NOT NULL,
    address      TEXT,
    village_id   INT UNSIGNED,
    date_of_birth DATE,
    gender       ENUM('MALE', 'FEMALE', 'OTHER'),
    CONSTRAINT fk_passengers_user    FOREIGN KEY (user_id)    REFERENCES users (id)             ON DELETE CASCADE  ON UPDATE CASCADE,
    CONSTRAINT fk_passengers_village FOREIGN KEY (village_id) REFERENCES villages (village_id)  ON DELETE SET NULL ON UPDATE CASCADE,
    UNIQUE KEY uq_passengers_user (user_id),
    INDEX idx_passengers_village (village_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Extended profile for PASSENGER role users';

-- =============================================================================
-- TABLE 4: bus_stops
-- =============================================================================
CREATE TABLE bus_stops (
    stop_id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    stop_name  VARCHAR(150)  NOT NULL,
    village_id INT UNSIGNED,
    latitude   DECIMAL(10,7) NOT NULL,
    longitude  DECIMAL(10,7) NOT NULL,
    status     ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT fk_bus_stops_village FOREIGN KEY (village_id) REFERENCES villages (village_id) ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_bus_stops_village (village_id),
    INDEX idx_bus_stops_status  (status),
    INDEX idx_bus_stops_coords  (latitude, longitude)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Individual bus stops within Tasgaon Taluka';

-- =============================================================================
-- TABLE 5: routes
-- =============================================================================
CREATE TABLE routes (
    route_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    route_name     VARCHAR(200)  NOT NULL,
    source         VARCHAR(150)  NOT NULL,
    destination    VARCHAR(150)  NOT NULL,
    distance_km    DECIMAL(6,2),
    estimated_time VARCHAR(50)   COMMENT 'Human-readable e.g. "45 minutes"',
    status         ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    INDEX idx_routes_status      (status),
    INDEX idx_routes_source_dest (source, destination)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Bus routes operated within or from Tasgaon Taluka';

-- =============================================================================
-- TABLE 6: buses  (conductor FK added via ALTER after conductors table exists)
-- =============================================================================
CREATE TABLE buses (
    bus_id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    bus_code            VARCHAR(50)  NOT NULL COMMENT 'Short internal identifier e.g. TSG-01',
    registration_number VARCHAR(20)  NOT NULL COMMENT 'DEMO: MH-10-DEMO-101',
    bus_type            ENUM('ORDINARY','SEMI_LUXURY','STUDENT_SPECIAL') NOT NULL DEFAULT 'ORDINARY',
    assigned_route_id   INT UNSIGNED,
    driver_name         VARCHAR(150),
    conductor_id        INT UNSIGNED,
    status              ENUM('ACTIVE','INACTIVE','MAINTENANCE','RETIRED') NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT fk_buses_route FOREIGN KEY (assigned_route_id) REFERENCES routes (route_id) ON DELETE SET NULL ON UPDATE CASCADE,
    UNIQUE KEY uq_buses_code   (bus_code),
    UNIQUE KEY uq_buses_reg_no (registration_number),
    INDEX idx_buses_route  (assigned_route_id),
    INDEX idx_buses_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Bus fleet. Use DEMO values until real data is entered via Admin dashboard.';

-- =============================================================================
-- TABLE 7: conductors
-- =============================================================================
CREATE TABLE conductors (
    conductor_id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED NOT NULL,
    employee_id     VARCHAR(50)     NOT NULL COMMENT 'Internal employee number',
    assigned_bus_id INT UNSIGNED,
    status          ENUM('ACTIVE','INACTIVE','ON_LEAVE') NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT fk_conductors_user FOREIGN KEY (user_id)         REFERENCES users (id)   ON DELETE CASCADE  ON UPDATE CASCADE,
    CONSTRAINT fk_conductors_bus  FOREIGN KEY (assigned_bus_id) REFERENCES buses (bus_id) ON DELETE SET NULL ON UPDATE CASCADE,
    UNIQUE KEY uq_conductors_user        (user_id),
    UNIQUE KEY uq_conductors_employee_id (employee_id),
    INDEX idx_conductors_bus    (assigned_bus_id),
    INDEX idx_conductors_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Extended profile for CONDUCTOR role users';

-- Add conductor FK to buses now that the conductors table exists
ALTER TABLE buses
    ADD CONSTRAINT fk_buses_conductor
        FOREIGN KEY (conductor_id) REFERENCES conductors (conductor_id) ON DELETE SET NULL ON UPDATE CASCADE;

-- =============================================================================
-- TABLE 8: route_stops
-- =============================================================================
CREATE TABLE route_stops (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    route_id            INT UNSIGNED     NOT NULL,
    stop_id             INT UNSIGNED     NOT NULL,
    stop_order          TINYINT UNSIGNED NOT NULL COMMENT 'Position along route (1, 2, 3, ...)',
    distance_from_start DECIMAL(6,2)     NOT NULL DEFAULT 0.00 COMMENT 'Distance in km from first stop',
    CONSTRAINT fk_route_stops_route FOREIGN KEY (route_id) REFERENCES routes    (route_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_route_stops_stop  FOREIGN KEY (stop_id)  REFERENCES bus_stops (stop_id)  ON DELETE CASCADE ON UPDATE CASCADE,
    UNIQUE KEY uq_route_stops_route_stop  (route_id, stop_id),
    UNIQUE KEY uq_route_stops_route_order (route_id, stop_order),
    INDEX idx_route_stops_stop (stop_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Ordered stops on each route with cumulative distance from origin';

-- =============================================================================
-- TABLE 9: pass_types
-- =============================================================================
CREATE TABLE pass_types (
    pass_type_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(150)      NOT NULL,
    duration_days SMALLINT UNSIGNED NOT NULL COMMENT 'Validity in days (30, 90, 365...)',
    price         DECIMAL(8,2)      NOT NULL,
    eligibility   VARCHAR(255)      COMMENT 'Who can apply',
    status        ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    INDEX idx_pass_types_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Types of bus passes: Student, General, Senior Citizen, etc.';

-- =============================================================================
-- TABLE 10: bus_passes
-- =============================================================================
CREATE TABLE bus_passes (
    pass_id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    passenger_id       INT UNSIGNED  NOT NULL,
    route_id           INT UNSIGNED  NOT NULL,
    pass_type_id       INT UNSIGNED  NOT NULL,
    source             VARCHAR(150)  NOT NULL,
    destination        VARCHAR(150)  NOT NULL,
    start_date         DATE,
    expiry_date        DATE,
    amount             DECIMAL(8,2)  NOT NULL,
    application_status ENUM('PENDING','APPROVED','REJECTED','ACTIVE','EXPIRED','CANCELLED') NOT NULL DEFAULT 'PENDING',
    applied_at         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_bus_passes_passenger FOREIGN KEY (passenger_id)  REFERENCES passengers (passenger_id) ON DELETE CASCADE  ON UPDATE CASCADE,
    CONSTRAINT fk_bus_passes_route     FOREIGN KEY (route_id)      REFERENCES routes     (route_id)     ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_bus_passes_pass_type FOREIGN KEY (pass_type_id)  REFERENCES pass_types (pass_type_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_bus_passes_passenger (passenger_id),
    INDEX idx_bus_passes_route     (route_id),
    INDEX idx_bus_passes_pass_type (pass_type_id),
    INDEX idx_bus_passes_status    (application_status),
    INDEX idx_bus_passes_expiry    (expiry_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Bus pass applications and their full lifecycle';

-- =============================================================================
-- TABLE 11: documents
-- =============================================================================
CREATE TABLE documents (
    document_id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pass_id             BIGINT UNSIGNED NOT NULL,
    document_type       ENUM('PHOTO','ID_PROOF','ADDRESS_PROOF','SCHOOL_ID','COLLEGE_ID','INCOME_CERT','OTHER') NOT NULL,
    file_path           VARCHAR(500)    NOT NULL COMMENT 'Relative path inside uploads/ directory',
    verification_status ENUM('PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'PENDING',
    uploaded_at         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_documents_pass FOREIGN KEY (pass_id) REFERENCES bus_passes (pass_id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_documents_pass   (pass_id),
    INDEX idx_documents_status (verification_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Documents uploaded for bus pass applications';

-- =============================================================================
-- TABLE 12: payments
-- =============================================================================
CREATE TABLE payments (
    payment_id     BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pass_id        BIGINT UNSIGNED NOT NULL,
    transaction_id VARCHAR(100)    NOT NULL COMMENT 'Payment gateway reference number',
    amount         DECIMAL(8,2)    NOT NULL,
    payment_method ENUM('UPI','DEBIT_CARD','CREDIT_CARD','NET_BANKING','CASH') NOT NULL,
    payment_status ENUM('PENDING','SUCCESS','FAILED','REFUNDED') NOT NULL DEFAULT 'PENDING',
    payment_date   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_pass FOREIGN KEY (pass_id) REFERENCES bus_passes (pass_id) ON DELETE CASCADE ON UPDATE CASCADE,
    UNIQUE KEY uq_payments_transaction (transaction_id),
    INDEX idx_payments_pass   (pass_id),
    INDEX idx_payments_status (payment_status),
    INDEX idx_payments_date   (payment_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Payment records for bus pass fees';

-- =============================================================================
-- TABLE 13: qr_passes
-- =============================================================================
CREATE TABLE qr_passes (
    qr_id        BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pass_id      BIGINT UNSIGNED NOT NULL,
    qr_token     VARCHAR(500)   NOT NULL COMMENT 'Structured token string used to generate QR image',
    generated_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status       ENUM('ACTIVE','USED','EXPIRED','REVOKED') NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT fk_qr_passes_pass FOREIGN KEY (pass_id) REFERENCES bus_passes (pass_id) ON DELETE CASCADE ON UPDATE CASCADE,
    UNIQUE KEY uq_qr_passes_token (qr_token(255)),
    INDEX idx_qr_passes_pass   (pass_id),
    INDEX idx_qr_passes_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='QR code tokens for digital bus passes';

-- =============================================================================
-- TABLE 14: gps_locations  (append-only telemetry)
-- =============================================================================
CREATE TABLE gps_locations (
    location_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    bus_id      INT UNSIGNED   NOT NULL,
    latitude    DECIMAL(10,7)  NOT NULL,
    longitude   DECIMAL(10,7)  NOT NULL,
    speed       DECIMAL(5,2)   COMMENT 'Speed in km/h',
    recorded_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_gps_locations_bus FOREIGN KEY (bus_id) REFERENCES buses (bus_id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_gps_bus         (bus_id),
    INDEX idx_gps_recorded_at (recorded_at),
    INDEX idx_gps_bus_time    (bus_id, recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Real-time GPS telemetry. High-volume append-only table.';

-- =============================================================================
-- TABLE 15: notifications
-- =============================================================================
CREATE TABLE notifications (
    notification_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED NOT NULL,
    title           VARCHAR(255)   NOT NULL,
    message         TEXT           NOT NULL,
    type            ENUM('INFO','SUCCESS','WARNING','ERROR') NOT NULL DEFAULT 'INFO',
    is_read         TINYINT(1)     NOT NULL DEFAULT 0,
    created_at      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_notifications_user    (user_id),
    INDEX idx_notifications_is_read (is_read),
    INDEX idx_notifications_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='In-app notifications for all user roles';

-- =============================================================================
-- TABLE 16: complaints
-- =============================================================================
CREATE TABLE complaints (
    complaint_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    passenger_id   INT UNSIGNED NOT NULL,
    subject        VARCHAR(255) NOT NULL,
    description    TEXT         NOT NULL,
    status         ENUM('OPEN','INVESTIGATING','RESOLVED','CLOSED') NOT NULL DEFAULT 'OPEN',
    admin_response TEXT,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_complaints_passenger FOREIGN KEY (passenger_id) REFERENCES passengers (passenger_id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_complaints_passenger (passenger_id),
    INDEX idx_complaints_status    (status),
    INDEX idx_complaints_created   (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Passenger complaints and admin responses';

-- =============================================================================
-- TABLE 17: feedback
-- =============================================================================
CREATE TABLE feedback (
    feedback_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    passenger_id INT UNSIGNED     NOT NULL,
    rating       TINYINT UNSIGNED NOT NULL COMMENT 'Rating from 1 to 5',
    message      TEXT,
    created_at   DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_feedback_passenger FOREIGN KEY (passenger_id) REFERENCES passengers (passenger_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_feedback_rating   CHECK (rating BETWEEN 1 AND 5),
    INDEX idx_feedback_passenger (passenger_id),
    INDEX idx_feedback_rating    (rating),
    INDEX idx_feedback_created   (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Passenger feedback and star ratings';

-- =============================================================================
-- TABLE 18: pass_verification_history
-- =============================================================================
CREATE TABLE pass_verification_history (
    verification_id     BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pass_id             BIGINT UNSIGNED NOT NULL,
    conductor_id        INT UNSIGNED    NOT NULL,
    bus_id              INT UNSIGNED    NOT NULL,
    verification_status ENUM('VALID','EXPIRED','ROUTE_MISMATCH','INVALID','REVOKED') NOT NULL,
    verified_at         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pvh_pass      FOREIGN KEY (pass_id)      REFERENCES bus_passes  (pass_id)      ON DELETE CASCADE  ON UPDATE CASCADE,
    CONSTRAINT fk_pvh_conductor FOREIGN KEY (conductor_id) REFERENCES conductors  (conductor_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_pvh_bus       FOREIGN KEY (bus_id)       REFERENCES buses        (bus_id)       ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_pvh_pass        (pass_id),
    INDEX idx_pvh_conductor   (conductor_id),
    INDEX idx_pvh_bus         (bus_id),
    INDEX idx_pvh_status      (verification_status),
    INDEX idx_pvh_verified_at (verified_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Audit log of all QR pass verifications by conductors';


-- =============================================================================
-- DEMO / SAMPLE DATA
-- All data below is fictional and clearly marked as DEMO.
-- Do NOT use real MSRTC bus registration numbers or official fares.
-- Replace via Admin dashboard before going live.
-- =============================================================================

-- Villages (Tasgaon Taluka)
INSERT INTO villages (village_name, taluka, status) VALUES
  ('Tasgaon',    'Tasgaon', 'ACTIVE'),
  ('Savlaj',     'Tasgaon', 'ACTIVE'),
  ('Manerajuri', 'Tasgaon', 'ACTIVE'),
  ('Nimani',     'Tasgaon', 'ACTIVE'),
  ('Visapur',    'Tasgaon', 'ACTIVE'),
  ('Bastawade',  'Tasgaon', 'ACTIVE'),
  ('Chinchani',  'Tasgaon', 'ACTIVE'),
  ('Turachi',    'Tasgaon', 'ACTIVE'),
  ('Borgaon',    'Tasgaon', 'ACTIVE'),
  ('Shirgaon',   'Tasgaon', 'ACTIVE');

-- Users
-- IMPORTANT: The password hashes below are PLACEHOLDER values.
-- The Spring Boot DataInitializer generates correct BCrypt hashes at startup.
-- If running this SQL independently, replace with BCrypt('password123') hashes.
INSERT INTO users (name, email, mobile, password, role, status) VALUES
  ('Admin User',     'admin@tasgaonbus.com',     '9000000001', '$2a$10$xMD5R.DEMO.PLACEHOLDER.admin.xxxxxxxxxxxxxxxxxxxxxxxxxxx', 'ADMIN',     'ACTIVE'),
  ('Ramesh Patil',   'conductor@tasgaonbus.com', '9000000002', '$2a$10$xMD5R.DEMO.PLACEHOLDER.cond.xxxxxxxxxxxxxxxxxxxxxxxxxxxxx', 'CONDUCTOR', 'ACTIVE'),
  ('Priya Desai',    'passenger@tasgaonbus.com', '9000000003', '$2a$10$xMD5R.DEMO.PLACEHOLDER.pass.xxxxxxxxxxxxxxxxxxxxxxxxxxxxx', 'PASSENGER', 'ACTIVE'),
  ('Suresh Jadhav',  'suresh@demo.test',         '9000000004', '$2a$10$xMD5R.DEMO.PLACEHOLDER.user4.xxxxxxxxxxxxxxxxxxxxxxxxxxxx', 'PASSENGER', 'ACTIVE'),
  ('Anita Kulkarni', 'anita@demo.test',          '9000000005', '$2a$10$xMD5R.DEMO.PLACEHOLDER.user5.xxxxxxxxxxxxxxxxxxxxxxxxxxxx', 'PASSENGER', 'ACTIVE'),
  ('Vijay Shinde',   'vijay.cond@demo.test',     '9000000006', '$2a$10$xMD5R.DEMO.PLACEHOLDER.user6.xxxxxxxxxxxxxxxxxxxxxxxxxxxx', 'CONDUCTOR', 'ACTIVE');

-- Passengers
INSERT INTO passengers (user_id, address, village_id, date_of_birth, gender) VALUES
  (3, 'Near Bus Stand, Tasgaon',   1, '2002-05-14', 'FEMALE'),
  (4, 'Main Road, Savlaj',         2, '1998-11-22', 'MALE'),
  (5, 'Nimani Phata, Nimani',      4, '2001-08-03', 'FEMALE');

-- Bus Stops (approximate coordinates for Tasgaon Taluka area)
INSERT INTO bus_stops (stop_name, village_id, latitude, longitude, status) VALUES
  ('Tasgaon Bus Stand',     1, 17.0367000, 74.6010000, 'ACTIVE'),
  ('Tasgaon Market',        1, 17.0378000, 74.6025000, 'ACTIVE'),
  ('Savlaj Phata',          2, 17.0552000, 74.5720000, 'ACTIVE'),
  ('Savlaj Village',        2, 17.0580000, 74.5690000, 'ACTIVE'),
  ('Manerajuri Stop',       3, 17.0200000, 74.6150000, 'ACTIVE'),
  ('Nimani Chowk',          4, 17.0050000, 74.5900000, 'ACTIVE'),
  ('Visapur Village Stop',  5, 17.0430000, 74.6300000, 'ACTIVE'),
  ('Bastawade Stop',        6, 17.0650000, 74.5850000, 'ACTIVE'),
  ('Chinchani Village',     7, 17.0780000, 74.5600000, 'ACTIVE'),
  ('Turachi Stop',          8, 16.9980000, 74.6050000, 'ACTIVE'),
  ('Borgaon Chowk',         9, 17.0120000, 74.5780000, 'ACTIVE'),
  ('Shirgaon Village Stop', 10,17.0890000, 74.6120000, 'ACTIVE');

-- Routes (DEMO — not official MSRTC routes)
INSERT INTO routes (route_name, source, destination, distance_km, estimated_time, status) VALUES
  ('Tasgaon - Savlaj - Chinchani', 'Tasgaon', 'Chinchani', 18.5, '40 minutes', 'ACTIVE'),
  ('Tasgaon - Nimani - Borgaon',   'Tasgaon', 'Borgaon',   14.0, '30 minutes', 'ACTIVE'),
  ('Tasgaon - Visapur - Shirgaon', 'Tasgaon', 'Shirgaon',  22.0, '50 minutes', 'ACTIVE'),
  ('Tasgaon - Turachi Circular',   'Tasgaon', 'Turachi',   12.0, '25 minutes', 'ACTIVE');

-- Buses (DEMO — MH-10-DEMO-xxx registrations are fictional)
INSERT INTO buses (bus_code, registration_number, bus_type, assigned_route_id, driver_name, conductor_id, status) VALUES
  ('TSG-DEMO-01', 'MH-10-DEMO-101', 'ORDINARY',        1, 'Mahesh Kamble (DEMO)',     NULL, 'ACTIVE'),
  ('TSG-DEMO-02', 'MH-10-DEMO-102', 'ORDINARY',        2, 'Kiran More (DEMO)',        NULL, 'ACTIVE'),
  ('TSG-DEMO-03', 'MH-10-DEMO-103', 'STUDENT_SPECIAL', 3, 'Santosh Pawar (DEMO)',    NULL, 'ACTIVE'),
  ('TSG-DEMO-04', 'MH-10-DEMO-104', 'SEMI_LUXURY',     4, 'Dattatray Yadav (DEMO)', NULL, 'INACTIVE');

-- Conductors
INSERT INTO conductors (user_id, employee_id, assigned_bus_id, status) VALUES
  (2, 'EMP-DEMO-0001', 1, 'ACTIVE'),
  (6, 'EMP-DEMO-0002', 2, 'ACTIVE');

-- Link conductors back to buses
UPDATE buses SET conductor_id = 1 WHERE bus_id = 1;
UPDATE buses SET conductor_id = 2 WHERE bus_id = 2;

-- Route Stops — Route 1: Tasgaon - Savlaj - Chinchani
INSERT INTO route_stops (route_id, stop_id, stop_order, distance_from_start) VALUES
  (1, 1, 1,  0.00), (1, 2, 2,  1.20), (1, 3, 3,  8.50),
  (1, 4, 4,  9.80), (1, 8, 5, 14.00), (1, 9, 6, 18.50);

-- Route 2: Tasgaon - Nimani - Borgaon
INSERT INTO route_stops (route_id, stop_id, stop_order, distance_from_start) VALUES
  (2,  1, 1,  0.00), (2,  5, 2,  6.50),
  (2,  6, 3,  9.00), (2, 11, 4, 14.00);

-- Route 3: Tasgaon - Visapur - Shirgaon
INSERT INTO route_stops (route_id, stop_id, stop_order, distance_from_start) VALUES
  (3,  1, 1,  0.00), (3,  7, 2,  7.00), (3, 12, 3, 22.00);

-- Route 4: Tasgaon - Turachi Circular
INSERT INTO route_stops (route_id, stop_id, stop_order, distance_from_start) VALUES
  (4,  1, 1,  0.00), (4,  6, 2,  5.00), (4, 10, 3, 12.00);

-- Pass Types (DEMO prices — verify & update via Admin dashboard)
INSERT INTO pass_types (name, duration_days, price, eligibility, status) VALUES
  ('Student Monthly Pass',   30,  150.00, 'Students with valid school/college ID',   'ACTIVE'),
  ('Student Quarterly Pass', 90,  400.00, 'Students with valid school/college ID',   'ACTIVE'),
  ('General Monthly Pass',   30,  300.00, 'General public — no restriction',          'ACTIVE'),
  ('General Quarterly Pass', 90,  800.00, 'General public — no restriction',          'ACTIVE'),
  ('Senior Citizen Monthly', 30,   75.00, 'Passengers aged 60+ with age proof',       'ACTIVE'),
  ('Annual Pass - General',  365, 2800.00,'General public — annual validity',         'ACTIVE');

-- Bus Passes (DEMO applications)
INSERT INTO bus_passes (passenger_id, route_id, pass_type_id, source, destination, start_date, expiry_date, amount, application_status) VALUES
  (1, 1, 1, 'Tasgaon Bus Stand', 'Savlaj Village',       '2026-09-01', '2026-09-30', 150.00, 'ACTIVE'),
  (2, 2, 3, 'Tasgaon Bus Stand', 'Borgaon Chowk',        '2026-09-01', '2026-09-30', 300.00, 'APPROVED'),
  (3, 3, 2, 'Tasgaon Bus Stand', 'Shirgaon Village Stop','2026-09-01', '2026-11-29', 400.00, 'PENDING');

-- Documents (DEMO file paths)
INSERT INTO documents (pass_id, document_type, file_path, verification_status) VALUES
  (1, 'PHOTO',      'uploads/1/photo_priya.jpg',      'VERIFIED'),
  (1, 'SCHOOL_ID',  'uploads/1/school_id_priya.jpg',  'VERIFIED'),
  (2, 'PHOTO',      'uploads/2/photo_suresh.jpg',     'VERIFIED'),
  (2, 'ID_PROOF',   'uploads/2/aadhaar_suresh.jpg',   'VERIFIED'),
  (3, 'PHOTO',      'uploads/3/photo_anita.jpg',      'PENDING'),
  (3, 'COLLEGE_ID', 'uploads/3/college_id_anita.jpg', 'PENDING');

-- Payments (DEMO transaction IDs)
INSERT INTO payments (pass_id, transaction_id, amount, payment_method, payment_status) VALUES
  (1, 'TXN-DEMO-2026090101', 150.00, 'UPI',         'SUCCESS'),
  (2, 'TXN-DEMO-2026090102', 300.00, 'NET_BANKING',  'SUCCESS'),
  (3, 'TXN-DEMO-2026090103', 400.00, 'DEBIT_CARD',   'PENDING');

-- QR Passes (DEMO tokens)
INSERT INTO qr_passes (pass_id, qr_token, status) VALUES
  (1, 'TSG#PASS000001#UID3#RT1#SRC1#DST4#EXP2026-09-30#SIG-DEMO-A1B2C3',  'ACTIVE'),
  (2, 'TSG#PASS000002#UID4#RT2#SRC1#DST11#EXP2026-09-30#SIG-DEMO-D4E5F6', 'ACTIVE');

-- GPS Locations (DEMO telemetry)
INSERT INTO gps_locations (bus_id, latitude, longitude, speed, recorded_at) VALUES
  (1, 17.0367000, 74.6010000,  0.00, '2026-09-04 08:00:00'),
  (1, 17.0412000, 74.5980000, 35.50, '2026-09-04 08:05:00'),
  (1, 17.0480000, 74.5890000, 40.00, '2026-09-04 08:10:00'),
  (2, 17.0367000, 74.6010000,  0.00, '2026-09-04 08:00:00'),
  (2, 17.0200000, 74.6100000, 38.00, '2026-09-04 08:07:00');

-- Notifications (DEMO)
INSERT INTO notifications (user_id, title, message, type, is_read) VALUES
  (3, 'Pass Approved',   'Your Student Monthly Pass has been approved. Your pass is now active.', 'SUCCESS', 0),
  (4, 'Pass Approved',   'Your General Monthly Pass has been approved and is ready for use.',     'SUCCESS', 1),
  (3, 'System Notice',   'Welcome to Smart Bus Pass System - Tasgaon Taluka! (DEMO)',             'INFO',    1),
  (2, 'Duty Assignment', 'You have been assigned to Bus TSG-DEMO-01 on Route 1. (DEMO)',          'INFO',    0);

-- Complaints (DEMO)
INSERT INTO complaints (passenger_id, subject, description, status, admin_response) VALUES
  (1, 'Bus arrived late',   'Bus on Route 1 was 20 minutes late on 2026-09-03 morning.', 'RESOLVED', 'Apologies for the delay. Issue logged with depot team. (DEMO response)'),
  (2, 'Seat not available', 'Bus was overcrowded and no seat was available. (DEMO)',       'OPEN',     NULL);

-- Feedback (DEMO)
INSERT INTO feedback (passenger_id, rating, message) VALUES
  (1, 5, 'System is very easy to use! Pass was approved quickly. (DEMO)'),
  (2, 4, 'Good service. QR scan was fast. (DEMO)'),
  (3, 3, 'Application is pending for too long. (DEMO)');

-- Pass Verification History (DEMO scans)
INSERT INTO pass_verification_history (pass_id, conductor_id, bus_id, verification_status, verified_at) VALUES
  (1, 1, 1, 'VALID',   '2026-09-04 08:15:00'),
  (1, 1, 1, 'VALID',   '2026-09-04 18:30:00'),
  (2, 2, 2, 'VALID',   '2026-09-04 09:00:00'),
  (3, 1, 1, 'INVALID', '2026-09-04 08:20:00');

-- =============================================================================
-- END OF SCHEMA
-- =============================================================================
