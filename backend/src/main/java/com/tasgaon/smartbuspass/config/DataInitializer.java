package com.tasgaon.smartbuspass.config;

import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class DataInitializer {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PassTypeRepository passTypeRepository;
    private final VillageRepository villageRepository;
    private final BusStopRepository busStopRepository;
    private final RouteRepository routeRepository;
    private final RouteStopRepository routeStopRepository;
    private final BusRepository busRepository;
    private final BusLocationRepository busLocationRepository;
    private final ConductorAssignmentRepository conductorAssignmentRepository;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @Bean
    @Transactional
    public CommandLineRunner initDatabase() {
        return args -> {
            dropLegacyTravelConstraints();
            migrateConductorApprovalStatus();
            migrateBusesColumns();
            deduplicateVillages();
            initUsers();
            verifyAndMigratePasswordHashes();
            initPassTypes();
            initTransitNetwork();
        };
    }

    private void deduplicateVillages() {
        try {
            List<Village> allVillages = villageRepository.findAll();
            if (allVillages.isEmpty()) {
                ensureVillageUniqueIndex();
                return;
            }

            Map<String, List<Village>> grouped = allVillages.stream()
                    .collect(Collectors.groupingBy(v -> v.getVillageName().trim().toLowerCase()));

            boolean hasDuplicates = grouped.values().stream().anyMatch(list -> list.size() > 1);
            if (!hasDuplicates) {
                log.info("Villages are already unique ({} villages). Ensuring unique index exists.", allVillages.size());
                ensureVillageUniqueIndex();
                return;
            }

            int duplicatesRemoved = 0;
            for (Map.Entry<String, List<Village>> entry : grouped.entrySet()) {
                List<Village> group = entry.getValue();
                if (group.size() <= 1) {
                    continue;
                }

                // Lowest ID is canonical keeper
                group.sort(Comparator.comparing(Village::getId));
                Village keeper = group.get(0);

                // Find best verified coordinates
                BigDecimal bestLat = keeper.getLatitude();
                BigDecimal bestLng = keeper.getLongitude();
                for (Village v : group) {
                    if (v.getLatitude() != null && v.getLongitude() != null) {
                        boolean isZero = v.getLatitude().compareTo(BigDecimal.ZERO) == 0 && v.getLongitude().compareTo(BigDecimal.ZERO) == 0;
                        boolean isGeneric = Math.abs(v.getLatitude().doubleValue() - 17.0) < 0.0001 && Math.abs(v.getLongitude().doubleValue() - 74.6) < 0.0001;
                        if (!isZero && !isGeneric) {
                            bestLat = v.getLatitude();
                            bestLng = v.getLongitude();
                            break;
                        } else if (!isZero && (bestLat == null || bestLat.compareTo(BigDecimal.ZERO) == 0)) {
                            bestLat = v.getLatitude();
                            bestLng = v.getLongitude();
                        }
                    }
                }

                // Find best pincode (6-digit)
                String bestPincode = keeper.getPincode();
                for (Village v : group) {
                    if (v.getPincode() != null && v.getPincode().trim().length() == 6 && !v.getPincode().trim().equals("000000")) {
                        bestPincode = v.getPincode().trim();
                        break;
                    }
                }

                // Proper capitalization
                String bestName = keeper.getVillageName().trim();
                for (Village v : group) {
                    if (v.getVillageName() != null && !v.getVillageName().isBlank() && Character.isUpperCase(v.getVillageName().trim().charAt(0))) {
                        bestName = v.getVillageName().trim();
                        break;
                    }
                }

                keeper.setVillageName(bestName);
                keeper.setTaluka("Tasgaon");
                keeper.setDistrict("Sangli");
                keeper.setPincode(bestPincode != null ? bestPincode : "416505");
                if (bestLat != null && bestLng != null) {
                    keeper.setLatitude(bestLat);
                    keeper.setLongitude(bestLng);
                }
                villageRepository.save(keeper);

                List<Long> duplicateIds = group.subList(1, group.size()).stream()
                        .map(Village::getId)
                        .collect(Collectors.toList());

                for (Long dupId : duplicateIds) {
                    jdbcTemplate.update("UPDATE bus_stops SET village_id = ? WHERE village_id = ?", keeper.getId(), dupId);
                    jdbcTemplate.update("UPDATE users SET village_id = ? WHERE village_id = ?", keeper.getId(), dupId);
                    jdbcTemplate.update("DELETE FROM villages WHERE id = ?", dupId);
                    duplicatesRemoved++;
                }
            }

            log.info("Deduplication completed: removed {} duplicate village rows. Retained {} unique villages.",
                    duplicatesRemoved, villageRepository.count());

            ensureVillageUniqueIndex();
        } catch (Exception e) {
            log.error("Error during village deduplication: {}", e.getMessage(), e);
        }
    }

    private void ensureVillageUniqueIndex() {
        try {
            Integer count = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'villages' AND INDEX_NAME = 'uk_village_name_taluka'",
                    Integer.class
            );
            if (count == null || count == 0) {
                jdbcTemplate.execute("ALTER TABLE villages ADD UNIQUE KEY uk_village_name_taluka (village_name, taluka)");
                log.info("Added UNIQUE constraint uk_village_name_taluka to villages table.");
            }
        } catch (Exception e) {
            log.warn("Note on village unique index: {}", e.getMessage());
        }
    }

    private void verifyAndMigratePasswordHashes() {
        try {
            List<User> allUsers = userRepository.findAll();
            for (User u : allUsers) {
                String hash = u.getPasswordHash();
                if (hash != null && !com.tasgaon.smartbuspass.service.AuthService.isBcryptHash(hash)) {
                    // Stored password hash is not BCrypt (e.g. legacy plaintext); securely encode it
                    u.setPasswordHash(passwordEncoder.encode(hash.trim()));
                    userRepository.save(u);
                    log.info("Migrated unhashed password to BCrypt for user ID: {} (email: {})", u.getId(), u.getEmail());
                }
            }
        } catch (Exception e) {
            log.warn("Password hash verification note: {}", e.getMessage());
        }
    }

    private void migrateConductorApprovalStatus() {
        try {
            if (jdbcTemplate != null) {
                jdbcTemplate.execute("UPDATE users SET is_active = true WHERE role = 'ROLE_CONDUCTOR' AND (is_active IS NULL OR is_active = false)");
                log.info("Ensured all conductor accounts have ACTIVE status without requiring admin approval.");
            }
        } catch (Exception e) {
            log.warn("Conductor status migration note: {}", e.getMessage());
        }
    }

    private void migrateBusesColumns() {
        try {
            if (jdbcTemplate != null) {
                jdbcTemplate.execute("ALTER TABLE buses MODIFY COLUMN bus_type VARCHAR(30) NOT NULL");
                jdbcTemplate.execute("ALTER TABLE buses MODIFY COLUMN status VARCHAR(30) NOT NULL DEFAULT 'AT_DEPOT'");
            }
        } catch (Exception e) {
            log.warn("Bus column migration note: {}", e.getMessage());
        }
    }

    private void dropLegacyTravelConstraints() {
        try {
            if (jdbcTemplate != null) {
                // Ensure standalone index on pass_id exists first so MySQL doesn't block dropping uk_travel_pass_date (FK error 1553)
                try {
                    jdbcTemplate.execute("ALTER TABLE travel_records ADD INDEX idx_travel_records_pass_id (pass_id)");
                } catch (Exception ignored) {}

                try {
                    jdbcTemplate.execute("ALTER TABLE travel_records DROP INDEX uk_travel_pass_date");
                    log.info("Dropped legacy single-trip constraint uk_travel_pass_date to allow Outward & Return commutes.");
                } catch (Exception ignored) {}

                try {
                    jdbcTemplate.execute("ALTER TABLE travel_records ADD CONSTRAINT uk_travel_pass_date_trip_type UNIQUE (pass_id, travel_date, trip_type)");
                    log.info("Ensured multi-commute constraint uk_travel_pass_date_trip_type (pass_id, travel_date, trip_type) is active.");
                } catch (Exception ignored) {}
            }
        } catch (Exception e) {
            log.warn("Travel constraints migration: {}", e.getMessage());
        }
    }

    private void initUsers() {
        // Admin Accounts (supporting admin@tasgaonbus.com, admin@yatrapass.com, and admin@demo.com)
        createAdminIfMissing("admin@tasgaonbus.com", "9876543210", "admin", "admin123", "Admin Demo");
        createAdminIfMissing("admin@yatrapass.com", "9876543229", "yatrapass_admin", "admin123", "YatraPass Admin");
        createAdminIfMissing("admin@demo.com", "9876543220", "admin_demo", "admin123", "Admin User");

        // Ensure admin@tasgaonbus.com password is always in sync with the expected value
        resetAdminPasswordIfNeeded("admin@tasgaonbus.com", "admin", "admin123");

        // Passenger accounts
        createIfMissing("passenger@tasgaonbus.com", "9876543212", "password123", "Passenger Demo", Role.ROLE_PASSENGER);
        createIfMissing("tanujakadam1709@gmail.com", "9876543213", "password123", "Tanuja Kadam", Role.ROLE_PASSENGER);
        createIfMissing("passenger@demo.com", "9876543222", "passenger123", "Passenger User", Role.ROLE_PASSENGER);

        // Individual Conductor Accounts (with COND002 username set to "ramesh" as well as "COND002")
        createConductorIfMissing("conductor@tasgaonbus.com", "9876543211", "conductor", "COND000", "password123", "Conductor Demo");
        createConductorIfMissing("conductor@demo.com", "9876543221", "conductor_demo", "COND000D", "conductor123", "Conductor User");
        createConductorIfMissing("cond001@tasgaonbus.com", "9876543231", "cond001", "COND001", "password123", "Suresh Patil (COND001)");
        createConductorIfMissing("cond002@tasgaonbus.com", "9876543232", "ramesh", "COND002", "password123", "Ramesh Shinde (COND002)");
        createConductorIfMissing("cond003@tasgaonbus.com", "9876543233", "cond003", "COND003", "password123", "Vikas Deshmukh (COND003)");
    }

    private void createAdminIfMissing(String email, String phone, String username, String rawPassword, String fullName) {
        Optional<User> existing = userRepository.findByEmailIgnoreCase(email)
                .or(() -> userRepository.findByUsernameIgnoreCase(username));
        if (existing.isPresent()) {
            User u = existing.get();
            boolean updated = false;
            if (u.getUsername() == null) {
                u.setUsername(username);
                updated = true;
            }
            if (u.getRole() != Role.ROLE_ADMIN) {
                u.setRole(Role.ROLE_ADMIN);
                updated = true;
            }
            if (!Boolean.TRUE.equals(u.getIsActive())) {
                u.setIsActive(true);
                updated = true;
            }
            if (updated) {
                userRepository.save(u);
            }
            return;
        }
        User user = User.builder()
                .fullName(fullName)
                .email(email)
                .phoneNumber(phone)
                .username(username)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .role(Role.ROLE_ADMIN)
                .isActive(true)
                .build();
        userRepository.save(user);
        log.info("Initialized default Admin user: {} ({}, username: {})", email, fullName, username);
    }

    /**
     * Idempotent Admin password reset: updates the stored BCrypt hash to match
     * the expected raw password if it does not already match. Runs at every startup.
     * No passwords or hashes are written to logs.
     */
    private void resetAdminPasswordIfNeeded(String email, String username, String expectedRawPassword) {
        try {
            Optional<User> opt = userRepository.findByEmailIgnoreCase(email)
                    .or(() -> userRepository.findByUsernameIgnoreCase(username));
            if (opt.isEmpty()) {
                log.warn("Admin password reset skipped – account not found: {}", email);
                return;
            }
            User admin = opt.get();
            String storedHash = admin.getPasswordHash();
            boolean alreadyMatches = storedHash != null
                    && com.tasgaon.smartbuspass.service.AuthService.isBcryptHash(storedHash)
                    && passwordEncoder.matches(expectedRawPassword, storedHash);
            if (!alreadyMatches) {
                admin.setPasswordHash(passwordEncoder.encode(expectedRawPassword));
                userRepository.save(admin);
                log.info("Admin password reset completed for user ID: {} (email: {})", admin.getId(), admin.getEmail());
            } else {
                log.info("Admin password already matches expected value – no reset needed for user ID: {}", admin.getId());
            }
        } catch (Exception e) {
            log.warn("Admin password reset note: {}", e.getMessage());
        }
    }

    private void createIfMissing(String email, String phone, String rawPassword, String fullName, Role role) {
        if (userRepository.existsByEmail(email)) {
            return;
        }
        User user = User.builder()
                .fullName(fullName)
                .email(email)
                .phoneNumber(phone)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .role(role)
                .isActive(true)
                .build();
        userRepository.save(user);
        log.info("Initialized default user: {} ({})", email, role);
    }

    private User createConductorIfMissing(String email, String phone, String username, String employeeId, String rawPassword, String fullName) {
        Optional<User> existing = userRepository.findByEmailIgnoreCase(email)
                .or(() -> userRepository.findByEmployeeIdIgnoreCase(employeeId))
                .or(() -> userRepository.findByUsernameIgnoreCase(username));
        if (existing.isPresent()) {
            User u = existing.get();
            boolean updated = false;
            if (u.getEmployeeId() == null) {
                u.setEmployeeId(employeeId);
                updated = true;
            }
            if (u.getUsername() == null || ("COND002".equalsIgnoreCase(employeeId) && !"ramesh".equalsIgnoreCase(u.getUsername()))) {
                u.setUsername(username);
                updated = true;
            }
            if (!Boolean.TRUE.equals(u.getIsActive())) {
                u.setIsActive(true);
                updated = true;
            }
            if (updated) {
                userRepository.save(u);
            }
            return u;
        }
        User user = User.builder()
                .fullName(fullName)
                .email(email)
                .phoneNumber(phone)
                .username(username)
                .employeeId(employeeId)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .role(Role.ROLE_CONDUCTOR)
                .isActive(true)
                .build();
        User saved = userRepository.save(user);
        log.info("Initialized conductor: {} ({}, EmpID: {})", email, username, employeeId);
        return saved;
    }

    private void initPassTypes() {
        if (passTypeRepository.count() > 0) {
            return;
        }

        List<PassType> passTypes = List.of(
                // 1. Student Category (30 Days & 90 Days)
                PassType.builder().category(PassCategory.STUDENT).duration(PassDuration.MONTHLY).discountPercentage(new BigDecimal("66.67")).description("Student Monthly Bus Pass - 30 Days (66.67% concession for schools and colleges)").isActive(true).build(),
                PassType.builder().category(PassCategory.STUDENT).duration(PassDuration.THREE_MONTHS).discountPercentage(new BigDecimal("70.00")).description("Student Three-Monthly Bus Pass - 90 Days (70% concession)").isActive(true).build(),

                // 2. Service Pass Category (30 Days & 90 Days)
                PassType.builder().category(PassCategory.SERVICE_PASS).duration(PassDuration.MONTHLY).discountPercentage(new BigDecimal("25.00")).description("Service Pass Monthly - 30 Days for Govt / Private Employees").isActive(true).build(),
                PassType.builder().category(PassCategory.SERVICE_PASS).duration(PassDuration.THREE_MONTHS).discountPercentage(new BigDecimal("30.00")).description("Service Pass Three-Monthly - 90 Days (30% concession)").isActive(true).build(),

                // 3. Physically Disabled Category (30 Days & 90 Days)
                PassType.builder().category(PassCategory.PHYSICALLY_DISABLED).duration(PassDuration.MONTHLY).discountPercentage(new BigDecimal("75.00")).description("Physically Disabled Concession Pass - 30 Days (75% concession)").isActive(true).build(),
                PassType.builder().category(PassCategory.PHYSICALLY_DISABLED).duration(PassDuration.THREE_MONTHS).discountPercentage(new BigDecimal("80.00")).description("Physically Disabled Concession Pass - 90 Days (80% concession)").isActive(true).build()
        );

        passTypeRepository.saveAll(passTypes);
        log.info("Initialized {} Pass Types", passTypes.size());
    }

    private void initTransitNetwork() {
        // Fix any existing bus_stops rows that have NULL verification_status
        // (from old schema before verification workflow was added)
        try {
            jdbcTemplate.execute(
                "UPDATE bus_stops SET verification_status = 'VERIFIED', verified = 1 " +
                "WHERE verification_status IS NULL AND verified = 1"
            );
            jdbcTemplate.execute(
                "UPDATE bus_stops SET verification_status = 'PENDING_VERIFICATION', verified = 0 " +
                "WHERE verification_status IS NULL"
            );
        } catch (Exception e) {
            log.warn("Could not fix legacy verification_status values: {}", e.getMessage());
        }

        if (busStopRepository.count() > 0) {
            return;
        }

        // Fetch or create sample villages if missing
        Village tasgaon = villageRepository.findAll().stream().filter(v -> "Tasgaon".equalsIgnoreCase(v.getVillageName())).findFirst()
                .orElseGet(() -> villageRepository.save(Village.builder().villageName("Tasgaon").taluka("Tasgaon").district("Sangli").pincode("416505").latitude(new BigDecimal("17.0345")).longitude(new BigDecimal("74.6012")).build()));

        Village savlaj = villageRepository.findAll().stream().filter(v -> "Savlaj".equalsIgnoreCase(v.getVillageName())).findFirst()
                .orElseGet(() -> villageRepository.save(Village.builder().villageName("Savlaj").taluka("Tasgaon").district("Sangli").pincode("416555").latitude(new BigDecimal("17.0980")).longitude(new BigDecimal("74.7210")).build()));

        Village bastawade = villageRepository.findAll().stream().filter(v -> "Bastawade".equalsIgnoreCase(v.getVillageName())).findFirst()
                .orElseGet(() -> villageRepository.save(Village.builder().villageName("Bastawade").taluka("Tasgaon").district("Sangli").pincode("416509").latitude(new BigDecimal("17.0650")).longitude(new BigDecimal("74.6600")).build()));

        Village manerajuri = villageRepository.findAll().stream().filter(v -> "Manerajuri".equalsIgnoreCase(v.getVillageName())).findFirst()
                .orElseGet(() -> villageRepository.save(Village.builder().villageName("Manerajuri").taluka("Tasgaon").district("Sangli").pincode("416539").latitude(new BigDecimal("16.9650")).longitude(new BigDecimal("74.6850")).build()));

        Village visapur = villageRepository.findAll().stream().filter(v -> "Visapur".equalsIgnoreCase(v.getVillageName())).findFirst()
                .orElseGet(() -> villageRepository.save(Village.builder().villageName("Visapur").taluka("Tasgaon").district("Sangli").pincode("416565").latitude(new BigDecimal("17.0800")).longitude(new BigDecimal("74.5500")).build()));

        // Create Bus Stops (seeded stops are pre-verified)
        BusStop depot = busStopRepository.save(BusStop.builder().stopName("Tasgaon Central Bus Depot").village(tasgaon).latitude(new BigDecimal("17.0345000")).longitude(new BigDecimal("74.6012000")).isMajorHub(true).verified(true).verificationStatus(com.tasgaon.smartbuspass.model.StopVerificationStatus.VERIFIED).build());
        BusStop college = busStopRepository.save(BusStop.builder().stopName("Tasgaon College Corner").village(tasgaon).latitude(new BigDecimal("17.0310000")).longitude(new BigDecimal("74.5980000")).isMajorHub(false).verified(true).verificationStatus(com.tasgaon.smartbuspass.model.StopVerificationStatus.VERIFIED).build());
        BusStop savlajStop = busStopRepository.save(BusStop.builder().stopName("Savlaj ST Stand").village(savlaj).latitude(new BigDecimal("17.0980000")).longitude(new BigDecimal("74.7210000")).isMajorHub(true).verified(true).verificationStatus(com.tasgaon.smartbuspass.model.StopVerificationStatus.VERIFIED).build());
        BusStop bastawadeStop = busStopRepository.save(BusStop.builder().stopName("Bastawade Phata").village(bastawade).latitude(new BigDecimal("17.0650000")).longitude(new BigDecimal("74.6600000")).isMajorHub(false).verified(true).verificationStatus(com.tasgaon.smartbuspass.model.StopVerificationStatus.VERIFIED).build());
        BusStop manerajuriStop = busStopRepository.save(BusStop.builder().stopName("Manerajuri Bus Stand").village(manerajuri).latitude(new BigDecimal("16.9650000")).longitude(new BigDecimal("74.6850000")).isMajorHub(true).verified(true).verificationStatus(com.tasgaon.smartbuspass.model.StopVerificationStatus.VERIFIED).build());
        BusStop visapurStop = busStopRepository.save(BusStop.builder().stopName("Visapur Phata").village(visapur).latitude(new BigDecimal("17.0800000")).longitude(new BigDecimal("74.5500000")).isMajorHub(false).verified(true).verificationStatus(com.tasgaon.smartbuspass.model.StopVerificationStatus.VERIFIED).build());
        BusStop tasgaonNaka = busStopRepository.save(BusStop.builder().stopName("Tasgaon Naka").village(tasgaon).latitude(new BigDecimal("17.0375000")).longitude(new BigDecimal("74.6050000")).isMajorHub(true).verified(true).verificationStatus(com.tasgaon.smartbuspass.model.StopVerificationStatus.VERIFIED).build());

        // Create Routes
        Route route1 = routeRepository.save(Route.builder()
                .routeCode("SVL-TSG-01")
                .routeName("Savlaj to Tasgaon Central Depot via Bastawade")
                .sourceStop(savlajStop)
                .destinationStop(depot)
                .totalDistanceKm(new BigDecimal("18.50"))
                .approxDurationMinutes(45)
                .isActive(true)
                .build());

        routeStopRepository.save(RouteStop.builder().route(route1).stop(savlajStop).stopSequence(1).distanceFromSourceKm(BigDecimal.ZERO).standardFare(BigDecimal.ZERO).build());
        routeStopRepository.save(RouteStop.builder().route(route1).stop(bastawadeStop).stopSequence(2).distanceFromSourceKm(new BigDecimal("10.00")).standardFare(new BigDecimal("18.00")).build());
        routeStopRepository.save(RouteStop.builder().route(route1).stop(college).stopSequence(3).distanceFromSourceKm(new BigDecimal("16.40")).standardFare(new BigDecimal("25.00")).build());
        routeStopRepository.save(RouteStop.builder().route(route1).stop(depot).stopSequence(4).distanceFromSourceKm(new BigDecimal("18.50")).standardFare(new BigDecimal("30.00")).build());

        Route route2 = routeRepository.save(Route.builder()
                .routeCode("TSG-MNR-02")
                .routeName("Tasgaon Central Depot to Manerajuri")
                .sourceStop(depot)
                .destinationStop(manerajuriStop)
                .totalDistanceKm(new BigDecimal("14.20"))
                .approxDurationMinutes(35)
                .isActive(true)
                .build());

        routeStopRepository.save(RouteStop.builder().route(route2).stop(depot).stopSequence(1).distanceFromSourceKm(BigDecimal.ZERO).standardFare(BigDecimal.ZERO).build());
        routeStopRepository.save(RouteStop.builder().route(route2).stop(college).stopSequence(2).distanceFromSourceKm(new BigDecimal("2.10")).standardFare(new BigDecimal("10.00")).build());
        routeStopRepository.save(RouteStop.builder().route(route2).stop(manerajuriStop).stopSequence(3).distanceFromSourceKm(new BigDecimal("14.20")).standardFare(new BigDecimal("25.00")).build());

        Route route3 = routeRepository.save(Route.builder()
                .routeCode("TSG-VSP-03")
                .routeName("Tasgaon Central Depot to Visapur")
                .sourceStop(depot)
                .destinationStop(visapurStop)
                .totalDistanceKm(new BigDecimal("12.00"))
                .approxDurationMinutes(30)
                .isActive(true)
                .build());

        routeStopRepository.save(RouteStop.builder().route(route3).stop(depot).stopSequence(1).distanceFromSourceKm(BigDecimal.ZERO).standardFare(BigDecimal.ZERO).build());
        routeStopRepository.save(RouteStop.builder().route(route3).stop(visapurStop).stopSequence(2).distanceFromSourceKm(new BigDecimal("12.00")).standardFare(new BigDecimal("20.00")).build());

        // Create Buses with Live Locations
        Bus bus1 = busRepository.save(Bus.builder().busNumber("MH-10-AZ-1001").busType(BusType.ORDINARY).totalSeats(50).currentRoute(route1).status(BusStatus.IN_TRANSIT).build());
        busLocationRepository.save(BusLocation.builder().bus(bus1).latitude(new BigDecimal("17.0450000")).longitude(new BigDecimal("74.6150000")).speedKmph(new BigDecimal("42.5")).heading(new BigDecimal("45.0")).build());

        Bus bus2 = busRepository.save(Bus.builder().busNumber("MH-10-AZ-1002").busType(BusType.SEMI_LUXURY).totalSeats(45).currentRoute(route2).status(BusStatus.IN_TRANSIT).build());
        busLocationRepository.save(BusLocation.builder().bus(bus2).latitude(new BigDecimal("17.0120000")).longitude(new BigDecimal("74.6300000")).speedKmph(new BigDecimal("38.0")).heading(new BigDecimal("135.0")).build());

        // Create initial duty assignment for today so conductor dashboard is active
        java.time.LocalDate today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Kolkata"));
        userRepository.findByEmail("conductor@tasgaonbus.com").ifPresent(conductor -> {
            if (conductorAssignmentRepository.findFirstByConductorIdAndAssignedDateAndStatus(conductor.getId(), today, "ACTIVE").isEmpty()) {
                conductorAssignmentRepository.save(ConductorAssignment.builder()
                        .conductor(conductor)
                        .bus(bus1)
                        .route(route1)
                        .assignedDate(today)
                        .shift(ShiftType.MORNING)
                        .status("ACTIVE")
                        .build());
                log.info("Initialized Conductor Duty for conductor@tasgaonbus.com on Bus {}", bus1.getBusNumber());
            }
        });
        userRepository.findByEmail("conductor@demo.com").ifPresent(conductor -> {
            if (conductorAssignmentRepository.findFirstByConductorIdAndAssignedDateAndStatus(conductor.getId(), today, "ACTIVE").isEmpty()) {
                conductorAssignmentRepository.save(ConductorAssignment.builder()
                        .conductor(conductor)
                        .bus(bus1)
                        .route(route1)
                        .assignedDate(today)
                        .shift(ShiftType.MORNING)
                        .status("ACTIVE")
                        .build());
            }
        });

        // Assign duties for COND001, COND002, COND003
        userRepository.findByEmployeeId("COND001").ifPresent(conductor -> {
            if (conductorAssignmentRepository.findFirstByConductorIdAndAssignedDateAndStatus(conductor.getId(), today, "ACTIVE").isEmpty()) {
                conductorAssignmentRepository.save(ConductorAssignment.builder()
                        .conductor(conductor)
                        .bus(bus1)
                        .route(route1)
                        .assignedDate(today)
                        .shift(ShiftType.MORNING)
                        .status("ACTIVE")
                        .build());
                log.info("Assigned COND001 to Bus {} on Route {}", bus1.getBusNumber(), route1.getRouteCode());
            }
        });

        userRepository.findByEmployeeId("COND002").ifPresent(conductor -> {
            if (conductorAssignmentRepository.findFirstByConductorIdAndAssignedDateAndStatus(conductor.getId(), today, "ACTIVE").isEmpty()) {
                conductorAssignmentRepository.save(ConductorAssignment.builder()
                        .conductor(conductor)
                        .bus(bus2)
                        .route(route2)
                        .assignedDate(today)
                        .shift(ShiftType.EVENING)
                        .status("ACTIVE")
                        .build());
                log.info("Assigned COND002 to Bus {} on Route {}", bus2.getBusNumber(), route2.getRouteCode());
            }
        });

        userRepository.findByEmployeeId("COND003").ifPresent(conductor -> {
            if (conductorAssignmentRepository.findFirstByConductorIdAndAssignedDateAndStatus(conductor.getId(), today, "ACTIVE").isEmpty()) {
                conductorAssignmentRepository.save(ConductorAssignment.builder()
                        .conductor(conductor)
                        .bus(bus1)
                        .route(route3)
                        .assignedDate(today)
                        .shift(ShiftType.FULL_DAY)
                        .status("ACTIVE")
                        .build());
                log.info("Assigned COND003 to Bus {} on Route {}", bus1.getBusNumber(), route3.getRouteCode());
            }
        });

        log.info("Initialized Transit Network: 6 stops, 3 routes, 2 active buses with GPS tracking");
    }
}
