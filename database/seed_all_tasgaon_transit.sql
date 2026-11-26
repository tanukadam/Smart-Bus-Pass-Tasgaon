-- ====================================================================
-- Smart Bus Pass - Tasgaon Taluka
-- Master Seed Data: All Villages, Bus Stops, Routes & Route Stops
-- ====================================================================

USE smart_bus_pass_tasgaon;

-- 1. Villages (20 Taluka Villages)
INSERT INTO villages (id, village_name, taluka, district, pincode, latitude, longitude) VALUES
(1, 'Tasgaon Central (City / Depot)', 'Tasgaon', 'Sangli', '416312', 17.0344830, 74.6033280),
(2, 'Savlaj', 'Tasgaon', 'Sangli', '416311', 17.0987120, 74.7431200),
(3, 'Manerajuri', 'Tasgaon', 'Sangli', '416308', 16.9634500, 74.6892300),
(4, 'Nimani', 'Tasgaon', 'Sangli', '416312', 17.0123400, 74.6321400),
(5, 'Visapur', 'Tasgaon', 'Sangli', '416312', 17.0012300, 74.5219800),
(6, 'Bastawade', 'Tasgaon', 'Sangli', '416312', 17.0512400, 74.6651200),
(7, 'Chinchani', 'Tasgaon', 'Sangli', '416312', 17.0678900, 74.5823100),
(8, 'Turachi', 'Tasgaon', 'Sangli', '416312', 16.9897600, 74.5678400),
(9, 'Borgaon', 'Tasgaon', 'Sangli', '416312', 17.0456100, 74.5523100),
(10, 'Shirgaon', 'Tasgaon', 'Sangli', '416312', 17.0812300, 74.6198700),
(11, 'Anjani', 'Tasgaon', 'Sangli', '416312', 17.0567800, 74.7214500),
(12, 'Jarandi', 'Tasgaon', 'Sangli', '416312', 17.0421900, 74.6983200),
(13, 'Nagaon Kavathe', 'Tasgaon', 'Sangli', '416312', 17.0894200, 74.6451200),
(14, 'Punadi', 'Tasgaon', 'Sangli', '416312', 17.0631200, 74.5712400),
(15, 'Dhavali', 'Tasgaon', 'Sangli', '416312', 17.0214500, 74.5421300),
(16, 'Yogewadi', 'Tasgaon', 'Sangli', '416308', 16.9821400, 74.6543100),
(17, 'Vasumbe', 'Tasgaon', 'Sangli', '416312', 17.0112300, 74.5891200),
(18, 'Matkunki', 'Tasgaon', 'Sangli', '416312', 17.1123400, 74.6612300),
(19, 'Ped', 'Tasgaon', 'Sangli', '416312', 17.1421300, 74.6784200),
(20, 'Siddhewadi', 'Tasgaon', 'Sangli', '416311', 17.0841200, 74.7123400)
ON DUPLICATE KEY UPDATE village_name = VALUES(village_name);

-- 2. Bus Stops (22 Key Transit Halts)
INSERT INTO bus_stops (id, stop_name, village_id, latitude, longitude, landmark, is_major_hub) VALUES
(1, 'Tasgaon ST Bus Stand (Depot)', 1, 17.0345000, 74.6033000, 'Near Shivaji Chowk', TRUE),
(2, 'Tasgaon College Corner (GPD College)', 1, 17.0392000, 74.6095000, 'Near GPD College Gate', FALSE),
(3, 'Bastawade Fata', 6, 17.0512000, 74.6651000, 'Main Road Bastawade', FALSE),
(4, 'Savlaj Bus Stand', 2, 17.0987000, 74.7431000, 'Central Market Savlaj', TRUE),
(5, 'Manerajuri ST Stand', 3, 16.9635000, 74.6892000, 'Market Yard Manerajuri', TRUE),
(6, 'Visapur ST Stand', 5, 17.0012000, 74.5219000, 'Village Center Visapur', TRUE),
(7, 'Tasgaon Shivaji Chowk (Market Yard)', 1, 17.0312000, 74.6012000, 'Central Vegetable Market', FALSE),
(8, 'Siddhewadi Bus Stand', 20, 17.0841000, 74.7123000, 'Near Primary Health Center', FALSE),
(9, 'Yogewadi Phata', 16, 16.9821000, 74.6543000, 'Yogewadi Cross Road', FALSE),
(10, 'Chinchani Ambegaon Fata', 7, 17.0678000, 74.5823000, 'Chinchani Bridge Corner', FALSE),
(11, 'Dhavali Bus Stand', 15, 17.0214000, 74.5421000, 'Main Grampanchayat Square', FALSE),
(12, 'Nimani ST Stand', 4, 17.0123000, 74.6321000, 'Nimani Bus Shelter', FALSE),
(13, 'Jarandi Phata', 12, 17.0421000, 74.6983000, 'Jarandi Village Entrance', FALSE),
(14, 'Anjani ST Stand', 11, 17.0567000, 74.7214000, 'R.R. Patil Memorial Circle', TRUE),
(15, 'Vasumbe Fata', 17, 17.0112000, 74.5891000, 'Vasumbe School Corner', FALSE),
(16, 'Turachi MIDC / Phata', 8, 16.9897000, 74.5678000, 'Industrial Area Main Gate', TRUE),
(17, 'Shirgaon Bus Stand', 10, 17.0812000, 74.6198000, 'Bhairavnath Temple Corner', FALSE),
(18, 'Punadi Fata', 14, 17.0631000, 74.5712000, 'Punadi Branch Road', FALSE),
(19, 'Borgaon ST Stand', 9, 17.0456000, 74.5523000, 'Grampanchayat Building', TRUE),
(20, 'Nagaon Fata', 13, 17.0894000, 74.6451000, 'Nagaon Kavathe Cross', FALSE),
(21, 'Matkunki Bus Stand', 18, 17.1123000, 74.6612000, 'Matkunki Central Stop', FALSE),
(22, 'Ped ST Stand', 19, 17.1421000, 74.6784000, 'Ped Main ST Stand', TRUE)
ON DUPLICATE KEY UPDATE stop_name = VALUES(stop_name), landmark = VALUES(landmark), is_major_hub = VALUES(is_major_hub);

-- 3. Routes (14 Comprehensive Taluka Corridors)
INSERT INTO routes (id, route_code, route_name, source_stop_id, destination_stop_id, total_distance_km, approx_duration_minutes, is_active) VALUES
(1, 'TSG-SVL-01', 'Tasgaon Depot to Savlaj via Bastawade', 1, 4, 18.50, 40, TRUE),
(2, 'SVL-TSG-01', 'Savlaj to Tasgaon Depot via Bastawade', 4, 1, 18.50, 40, TRUE),
(3, 'TSG-MNR-02', 'Tasgaon Depot to Manerajuri via College', 1, 5, 14.20, 30, TRUE),
(4, 'MNR-TSG-02', 'Manerajuri to Tasgaon Depot via College', 5, 1, 14.20, 30, TRUE),
(5, 'TSG-VSP-03', 'Tasgaon Depot to Visapur via Chinchani', 1, 6, 16.00, 35, TRUE),
(6, 'VSP-TSG-03', 'Visapur to Tasgaon Depot via Chinchani', 6, 1, 16.00, 35, TRUE),
(7, 'TSG-ANJ-04', 'Tasgaon Depot to Anjani via Nimani', 1, 14, 21.00, 45, TRUE),
(8, 'ANJ-TSG-04', 'Anjani to Tasgaon Depot via Nimani', 14, 1, 21.00, 45, TRUE),
(9, 'TSG-TRC-05', 'Tasgaon Depot to Turachi MIDC via Vasumbe', 1, 16, 12.50, 25, TRUE),
(10, 'TRC-TSG-05', 'Turachi MIDC to Tasgaon Depot via Vasumbe', 16, 1, 12.50, 25, TRUE),
(11, 'TSG-BRG-06', 'Tasgaon Depot to Borgaon via Shirgaon', 1, 19, 15.00, 30, TRUE),
(12, 'BRG-TSG-06', 'Borgaon to Tasgaon Depot via Shirgaon', 19, 1, 15.00, 30, TRUE),
(13, 'TSG-PED-07', 'Tasgaon Depot to Ped via Nagaon', 1, 22, 19.00, 40, TRUE),
(14, 'PED-TSG-07', 'Ped to Tasgaon Depot via Nagaon', 22, 1, 19.00, 40, TRUE)
ON DUPLICATE KEY UPDATE 
    route_name = VALUES(route_name),
    source_stop_id = VALUES(source_stop_id),
    destination_stop_id = VALUES(destination_stop_id),
    total_distance_km = VALUES(total_distance_km),
    approx_duration_minutes = VALUES(approx_duration_minutes),
    is_active = VALUES(is_active);

-- 4. Route Stops for all 14 Routes (Clean and re-insert to guarantee strict sequential integrity)
DELETE FROM route_stops WHERE route_id BETWEEN 1 AND 14;

-- Route 1: TSG-SVL-01 (Tasgaon -> Savlaj)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(1, 1, 1, 0.00, 0.00),
(1, 2, 2, 2.10, 10.00),
(1, 3, 3, 8.50, 18.00),
(1, 8, 4, 13.50, 22.00),
(1, 4, 5, 18.50, 30.00);

-- Route 2: SVL-TSG-01 (Savlaj -> Tasgaon)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(2, 4, 1, 0.00, 0.00),
(2, 8, 2, 5.00, 10.00),
(2, 3, 3, 10.00, 18.00),
(2, 2, 4, 16.40, 25.00),
(2, 1, 5, 18.50, 30.00);

-- Route 3: TSG-MNR-02 (Tasgaon -> Manerajuri)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(3, 1, 1, 0.00, 0.00),
(3, 7, 2, 1.20, 10.00),
(3, 2, 3, 2.10, 10.00),
(3, 9, 4, 8.00, 16.00),
(3, 5, 5, 14.20, 25.00);

-- Route 4: MNR-TSG-02 (Manerajuri -> Tasgaon)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(4, 5, 1, 0.00, 0.00),
(4, 9, 2, 6.20, 12.00),
(4, 2, 3, 12.10, 20.00),
(4, 7, 4, 13.00, 22.00),
(4, 1, 5, 14.20, 25.00);

-- Route 5: TSG-VSP-03 (Tasgaon -> Visapur)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(5, 1, 1, 0.00, 0.00),
(5, 10, 2, 6.50, 12.00),
(5, 11, 3, 11.00, 18.00),
(5, 6, 4, 16.00, 26.00);

-- Route 6: VSP-TSG-03 (Visapur -> Tasgaon)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(6, 6, 1, 0.00, 0.00),
(6, 11, 2, 5.00, 10.00),
(6, 10, 3, 9.50, 16.00),
(6, 1, 4, 16.00, 26.00);

-- Route 7: TSG-ANJ-04 (Tasgaon -> Anjani)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(7, 1, 1, 0.00, 0.00),
(7, 12, 2, 7.50, 14.00),
(7, 13, 3, 14.00, 22.00),
(7, 14, 4, 21.00, 32.00);

-- Route 8: ANJ-TSG-04 (Anjani -> Tasgaon)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(8, 14, 1, 0.00, 0.00),
(8, 13, 2, 7.00, 12.00),
(8, 12, 3, 13.50, 22.00),
(8, 1, 4, 21.00, 32.00);

-- Route 9: TSG-TRC-05 (Tasgaon -> Turachi)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(9, 1, 1, 0.00, 0.00),
(9, 15, 2, 5.50, 10.00),
(9, 16, 3, 12.50, 20.00);

-- Route 10: TRC-TSG-05 (Turachi -> Tasgaon)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(10, 16, 1, 0.00, 0.00),
(10, 15, 2, 7.00, 12.00),
(10, 1, 3, 12.50, 20.00);

-- Route 11: TSG-BRG-06 (Tasgaon -> Borgaon)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(11, 1, 1, 0.00, 0.00),
(11, 17, 2, 6.00, 10.00),
(11, 18, 3, 10.50, 18.00),
(11, 19, 4, 15.00, 25.00);

-- Route 12: BRG-TSG-06 (Borgaon -> Tasgaon)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(12, 19, 1, 0.00, 0.00),
(12, 18, 2, 4.50, 10.00),
(12, 17, 3, 9.00, 16.00),
(12, 1, 4, 15.00, 25.00);

-- Route 13: TSG-PED-07 (Tasgaon -> Ped)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(13, 1, 1, 0.00, 0.00),
(13, 20, 2, 8.00, 14.00),
(13, 21, 3, 13.50, 22.00),
(13, 22, 4, 19.00, 30.00);

-- Route 14: PED-TSG-07 (Ped -> Tasgaon)
INSERT INTO route_stops (route_id, stop_id, stop_sequence, distance_from_source_km, standard_fare) VALUES
(14, 22, 1, 0.00, 0.00),
(14, 21, 2, 5.50, 10.00),
(14, 20, 3, 11.00, 18.00),
(14, 1, 4, 19.00, 30.00);
