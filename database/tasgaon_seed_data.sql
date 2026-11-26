-- ====================================================================
-- Smart Bus Pass Management & Real-Time Bus Tracking System
-- Tasgaon Taluka, Sangli District, Maharashtra, India
-- Sample & Master Seed Data
-- ====================================================================

USE smart_bus_pass_tasgaon;

-- --------------------------------------------------------------------
-- 1. Villages of Tasgaon Taluka (with representative GPS coordinates)
-- --------------------------------------------------------------------
INSERT INTO villages (id, village_name, taluka, district, pincode, latitude, longitude) VALUES
(1, 'Tasgaon Central (Depot)', 'Tasgaon', 'Sangli', '416312', 17.0344830, 74.6033280),
(2, 'Savlaj', 'Tasgaon', 'Sangli', '416311', 17.0987120, 74.7431200),
(3, 'Manerajuri', 'Tasgaon', 'Sangli', '416308', 16.9634500, 74.6892300),
(4, 'Nimani', 'Tasgaon', 'Sangli', '416312', 17.0678200, 74.6543100),
(5, 'Visapur', 'Tasgaon', 'Sangli', '416312', 17.0012400, 74.5218900),
(6, 'Bastawade', 'Tasgaon', 'Sangli', '416312', 17.0542300, 74.6734100),
(7, 'Chinchani', 'Tasgaon', 'Sangli', '416312', 17.0123400, 74.6412000),
(8, 'Turachi', 'Tasgaon', 'Sangli', '416312', 16.9897600, 74.5678400),
(9, 'Borgaon', 'Tasgaon', 'Sangli', '416312', 17.0456100, 74.5523100),
(10, 'Shirgaon', 'Tasgaon', 'Sangli', '416312', 17.0812300, 74.6198700)
ON DUPLICATE KEY UPDATE village_name = VALUES(village_name);

-- --------------------------------------------------------------------
-- 2. Bus Stops across Tasgaon Taluka
-- --------------------------------------------------------------------
INSERT INTO bus_stops (id, stop_name, village_id, latitude, longitude, landmark, is_major_hub) VALUES
(1, 'Tasgaon ST Bus Stand (Depot)', 1, 17.0345000, 74.6033000, 'Near Shivaji Chowk & Tasgaon Depot', TRUE),
(2, 'Tasgaon College Corner (GPD College)', 1, 17.0392000, 74.6095000, 'Near G.P.D. College Gate', FALSE),
(3, 'Bastawade Fata', 6, 17.0512000, 74.6651000, 'Bastawade Main Road Junction', FALSE),
(4, 'Bastawade Gram Panchayat', 6, 17.0542300, 74.6734100, 'Gram Panchayat Office', FALSE),
(5, 'Savlaj Bus Stand', 2, 17.0987000, 74.7431000, 'Savlaj Central Market', TRUE),
(6, 'Savlaj High School Stop', 2, 17.1021000, 74.7456000, 'Near Shri Shivaji Vidyalaya', FALSE),
(7, 'Chinchani Phata', 7, 17.0150000, 74.6380000, 'Tasgaon-Sangli Road Phata', FALSE),
(8, 'Manerajuri ST Stand', 3, 16.9635000, 74.6892000, 'Manerajuri Market Yard', TRUE),
(9, 'Nimani Phata', 4, 17.0650000, 74.6510000, 'Nimani Crossroad', FALSE),
(10, 'Nimani Gaothan', 4, 17.0678000, 74.6543000, 'Nimani Maruti Temple', FALSE),
(11, 'Visapur ST Stand', 5, 17.0012000, 74.5219000, 'Visapur Village Center', TRUE),
(12, 'Turachi Fata', 8, 16.9897000, 74.5678000, 'Turachi Main Road Turn', FALSE),
(13, 'Borgaon Stand', 9, 17.0456000, 74.5523000, 'Borgaon Old Chowk', FALSE),
(14, 'Shirgaon Stop', 10, 17.0812000, 74.6198000, 'Shirgaon Bus Kiosk', FALSE)
ON DUPLICATE KEY UPDATE stop_name = VALUES(stop_name);

-- --------------------------------------------------------------------
-- 3. Default Users (Pass: password123 with BCrypt hash)
-- BCrypt $2a$12$e8x/y3Dpv88qf39h2f/Hxe3XjY9rP7W4I/n9BkW5Y.dZ8B0e2n2iK is "password123"
-- --------------------------------------------------------------------
INSERT INTO users (id, full_name, email, phone_number, password_hash, role, aadhar_number, address, village_id, is_active) VALUES
(1, 'Tasgaon Depot Administrator', 'admin@tasgaonbus.com', '9822001122', '$2a$12$e8x/y3Dpv88qf39h2f/Hxe3XjY9rP7W4I/n9BkW5Y.dZ8B0e2n2iK', 'ROLE_ADMIN', '111122223333', 'MSRTC Depot Office, Tasgaon', 1, TRUE),
(2, 'Ramesh Patil (Conductor)', 'conductor@tasgaonbus.com', '9822003344', '$2a$12$e8x/y3Dpv88qf39h2f/Hxe3XjY9rP7W4I/n9BkW5Y.dZ8B0e2n2iK', 'ROLE_CONDUCTOR', '222233334444', 'Staff Colony, Tasgaon Depot', 1, TRUE),
(3, 'Amit Shinde (Student Passenger)', 'passenger@tasgaonbus.com', '9822005566', '$2a$12$e8x/y3Dpv88qf39h2f/Hxe3XjY9rP7W4I/n9BkW5Y.dZ8B0e2n2iK', 'ROLE_PASSENGER', '333344445555', 'Near Market Yard, Savlaj', 2, TRUE)
ON DUPLICATE KEY UPDATE email = VALUES(email);

-- --------------------------------------------------------------------
-- 4. Pass Types with Discounts (Standard Academic / Commuter Rates)
-- --------------------------------------------------------------------
INSERT INTO pass_types (id, category, duration, discount_percentage, description, is_active) VALUES
(1, 'STUDENT', 'MONTHLY', 66.67, 'Subsidized monthly student pass for registered school and college students in Tasgaon Taluka.', TRUE),
(2, 'STUDENT', 'QUARTERLY', 70.00, 'Quarterly (3 months) student concession pass with extended subsidy.', TRUE),
(3, 'STUDENT', 'ACADEMIC_YEAR', 75.00, 'Full academic year (10 months) pass for university/polytechnic students.', TRUE),
(4, 'GENERAL', 'MONTHLY', 30.00, 'Monthly commuter pass for daily passengers, office employees, and traders.', TRUE),
(5, 'GENERAL', 'QUARTERLY', 35.00, 'Quarterly commuter pass offering 35% fare concession across Taluka routes.', TRUE),
(6, 'SENIOR_CITIZEN', 'MONTHLY', 50.00, 'Special 50% concession for senior citizens residing in Tasgaon Taluka.', TRUE)
ON DUPLICATE KEY UPDATE category = VALUES(category);

-- --------------------------------------------------------------------
-- 5. Standard Bus Routes in Tasgaon Taluka
-- --------------------------------------------------------------------
INSERT INTO routes (id, route_code, route_name, source_stop_id, destination_stop_id, total_distance_km, approx_duration_minutes, is_active) VALUES
(1, 'TSG-SVL-01', 'Tasgaon Depot to Savlaj via Bastawade', 1, 5, 18.50, 40, TRUE),
(2, 'SVL-TSG-01', 'Savlaj to Tasgaon Depot via Bastawade', 5, 1, 18.50, 40, TRUE),
(3, 'TSG-MNR-02', 'Tasgaon Depot to Manerajuri via Chinchani', 1, 8, 14.20, 30, TRUE),
(4, 'TSG-VSP-03', 'Tasgaon Depot to Visapur via Borgaon', 1, 11, 16.00, 35, TRUE),
(5, 'TSG-NMN-04', 'Tasgaon Depot to Nimani via Shirgaon', 1, 10, 11.80, 25, TRUE)
ON DUPLICATE KEY UPDATE route_code = VALUES(route_code);

-- --------------------------------------------------------------------
-- 6. Route Intermediate Stops with Distances & Fares
-- --------------------------------------------------------------------
-- Route 1: Tasgaon -> Savlaj
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(1, 1, 1, 0.00, 0.00),    -- Tasgaon Depot
(1, 2, 2, 2.10, 10.00),   -- College Corner
(1, 3, 3, 7.80, 15.00),   -- Bastawade Fata
(1, 4, 4, 10.20, 20.00),  -- Bastawade Gram Panchayat
(1, 5, 5, 18.50, 30.00)   -- Savlaj Bus Stand
ON DUPLICATE KEY UPDATE standard_fare = VALUES(standard_fare);

-- Route 2: Savlaj -> Tasgaon Depot
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(2, 5, 1, 0.00, 0.00),    -- Savlaj Bus Stand
(2, 6, 2, 1.50, 10.00),   -- Savlaj High School Stop
(2, 4, 3, 8.30, 15.00),   -- Bastawade Gram Panchayat
(2, 3, 4, 10.70, 20.00),  -- Bastawade Fata
(2, 2, 5, 16.40, 25.00),  -- College Corner
(2, 1, 6, 18.50, 30.00)   -- Tasgaon Depot
ON DUPLICATE KEY UPDATE standard_fare = VALUES(standard_fare);

-- Route 3: Tasgaon -> Manerajuri
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(3, 1, 1, 0.00, 0.00),    -- Tasgaon Depot
(3, 7, 2, 5.50, 15.00),   -- Chinchani Phata
(3, 8, 3, 14.20, 25.00)   -- Manerajuri ST Stand
ON DUPLICATE KEY UPDATE standard_fare = VALUES(standard_fare);

-- Route 4: Tasgaon -> Visapur
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(4, 1, 1, 0.00, 0.00),    -- Tasgaon Depot
(4, 13, 2, 6.20, 15.00),  -- Borgaon Stand
(4, 12, 3, 11.00, 20.00), -- Turachi Fata
(4, 11, 4, 16.00, 25.00)  -- Visapur ST Stand
ON DUPLICATE KEY UPDATE standard_fare = VALUES(standard_fare);

-- Route 5: Tasgaon -> Nimani
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(5, 1, 1, 0.00, 0.00),    -- Tasgaon Depot
(5, 14, 2, 5.20, 10.00),  -- Shirgaon Stop
(5, 9, 3, 9.80, 15.00),   -- Nimani Phata
(5, 10, 4, 11.80, 20.00)  -- Nimani Gaothan
ON DUPLICATE KEY UPDATE standard_fare = VALUES(standard_fare);

-- --------------------------------------------------------------------
-- 7. Demo Buses (Clearly tagged demo fleet for academic demonstration)
-- --------------------------------------------------------------------
INSERT INTO buses (id, bus_number, bus_type, total_seats, current_route_id, status) VALUES
(1, 'MH-10-DEMO-101', 'ORDINARY', 52, 1, 'IN_TRANSIT'),
(2, 'MH-10-DEMO-102', 'ORDINARY', 52, 3, 'IN_TRANSIT'),
(3, 'MH-10-DEMO-103', 'STUDENT_SPECIAL', 48, 1, 'AT_DEPOT'),
(4, 'MH-10-DEMO-104', 'SEMI_LUXURY', 45, 4, 'IN_TRANSIT'),
(5, 'MH-10-DEMO-105', 'ORDINARY', 52, 5, 'AT_DEPOT')
ON DUPLICATE KEY UPDATE bus_number = VALUES(bus_number);

-- --------------------------------------------------------------------
-- 8. Conductor Shift Assignments
-- --------------------------------------------------------------------
INSERT INTO conductor_assignments (id, conductor_id, bus_id, route_id, assigned_date, shift, status) VALUES
(1, 2, 1, 1, CURDATE(), 'MORNING', 'ACTIVE')
ON DUPLICATE KEY UPDATE status = VALUES(status);

-- --------------------------------------------------------------------
-- 9. Initial Live Bus Coordinates (On Tasgaon - Savlaj Route)
-- --------------------------------------------------------------------
INSERT INTO bus_locations (bus_id, latitude, longitude, speed_kmph, heading) VALUES
(1, 17.0621400, 74.6812000, 38.5, 65.0),
(2, 16.9892000, 74.6621000, 42.0, 140.0),
(4, 17.0210000, 74.5420000, 35.0, 250.0)
ON DUPLICATE KEY UPDATE 
    latitude = VALUES(latitude),
    longitude = VALUES(longitude),
    speed_kmph = VALUES(speed_kmph);

-- --------------------------------------------------------------------
-- 10. Sample Pass Application & Active Digital Pass for Demo Passenger
-- --------------------------------------------------------------------
INSERT INTO pass_applications (id, application_number, passenger_id, pass_type_id, source_stop_id, destination_stop_id, route_id, institution_name, student_id_number, status, calculated_fare, applied_at, reviewed_by, reviewed_at) VALUES
(1, 'APP-TSG-2026-0001', 3, 1, 5, 2, 2, 'G.P.D. College, Tasgaon', 'STU-2026-889', 'ISSUED', 300.00, DATE_SUB(NOW(), INTERVAL 5 DAY), 1, DATE_SUB(NOW(), INTERVAL 4 DAY))
ON DUPLICATE KEY UPDATE application_number = VALUES(application_number);

INSERT INTO payments (id, transaction_reference, application_id, amount, payment_gateway, payment_method, payment_status, payment_timestamp) VALUES
(1, 'TXN-TSG-2026-781902', 1, 300.00, 'DEMO_UPI_GATEWAY', 'UPI', 'SUCCESS', DATE_SUB(NOW(), INTERVAL 4 DAY))
ON DUPLICATE KEY UPDATE transaction_reference = VALUES(transaction_reference);

INSERT INTO digital_passes (id, pass_number, application_id, passenger_id, route_id, source_stop_id, destination_stop_id, start_date, expiry_date, qr_payload_hash, qr_image_url, status, issued_at) VALUES
(1, 'PASS-TSG-2026-0001', 1, 3, 2, 5, 2, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'TSG-VALID#PASS-TSG-2026-0001#USR3#RT2#EXP20260930#SIG-DEMO-SECURE-HASH', '/uploads/qrcodes/PASS-TSG-2026-0001.png', 'ACTIVE', NOW())
ON DUPLICATE KEY UPDATE pass_number = VALUES(pass_number);
