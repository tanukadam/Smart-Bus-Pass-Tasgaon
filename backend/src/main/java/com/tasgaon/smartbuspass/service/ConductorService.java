package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.ConductorDTO;
import com.tasgaon.smartbuspass.dto.ConductorSaveRequest;
import com.tasgaon.smartbuspass.dto.VerificationResponse;
import com.tasgaon.smartbuspass.dto.VerifyPassRequest;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ConductorService {

    private final DigitalPassRepository digitalPassRepository;
    private final PassVerificationRepository verificationRepository;
    private final ConductorAssignmentRepository assignmentRepository;
    private final UserRepository userRepository;
    private final BusRepository busRepository;
    private final RouteRepository routeRepository;
    private final PasswordEncoder passwordEncoder;

    private static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");

    public Optional<ConductorAssignment> getMyDuty(Long conductorId) {
        LocalDate today = LocalDate.now(IST_ZONE);
        Optional<ConductorAssignment> assignment = assignmentRepository
                .findFirstByConductorIdAndAssignedDateAndStatus(conductorId, today, "ACTIVE");
        if (assignment.isEmpty()) {
            assignment = assignmentRepository.findFirstByConductorIdAndStatusOrderByAssignedDateDesc(conductorId, "ACTIVE");
        }
        return assignment;
    }

    public List<PassVerification> getVerificationHistory(Long conductorId) {
        return verificationRepository.findByConductorIdOrderByScannedAtDesc(conductorId);
    }

    @Transactional
    public VerificationResponse verifyPass(Long conductorId, VerifyPassRequest request) {
        User conductor = userRepository.findById(conductorId)
                .orElseThrow(() -> new IllegalArgumentException("Conductor not found"));

        Optional<ConductorAssignment> dutyOpt = getMyDuty(conductorId);

        Bus assignedBus = null;
        Route assignedRoute = null;
        if (dutyOpt.isPresent()) {
            assignedBus = dutyOpt.get().getBus();
            assignedRoute = dutyOpt.get().getRoute();
        } else if (request.getBusId() != null) {
            assignedBus = busRepository.findById(request.getBusId()).orElse(null);
            if (assignedBus != null) {
                assignedRoute = assignedBus.getCurrentRoute();
            }
        }

        // Parse QR data - either payload like TSG#PASS-TSG-2026-0001#... or raw pass number
        String rawData = request.getQrData() != null ? request.getQrData().trim() : "";
        String passNumber = rawData;
        if (rawData.startsWith("TSG#")) {
            String[] parts = rawData.split("#");
            if (parts.length > 1) {
                passNumber = parts[1];
            }
        }

        Optional<DigitalPass> passOpt = digitalPassRepository.findByPassNumber(passNumber);
        if (passOpt.isEmpty()) {
            log.warn("Invalid pass scanned: {}", passNumber);
            return VerificationResponse.builder()
                    .result(VerificationResult.INVALID_PASS)
                    .message("Pass not found in system or invalid QR barcode.")
                    .scannedAt(LocalDateTime.now())
                    .build();
        }

        DigitalPass pass = passOpt.get();
        LocalDate today = LocalDate.now(IST_ZONE);
        VerificationResult result;
        String message;

        if (pass.getStatus() != PassStatus.ACTIVE) {
            result = VerificationResult.INVALID_PASS;
            message = "Pass is currently " + pass.getStatus().name();
        } else if (today.isBefore(pass.getStartDate())) {
            result = VerificationResult.INVALID_PASS;
            message = "Pass is not yet active (Starts on " + pass.getStartDate() + ")";
        } else if (today.isAfter(pass.getExpiryDate())) {
            result = VerificationResult.EXPIRED;
            message = "Pass expired on " + pass.getExpiryDate();
        } else if (assignedRoute != null && pass.getRoute() != null && !pass.getRoute().getId().equals(assignedRoute.getId())) {
            result = VerificationResult.ROUTE_MISMATCH;
            message = "Pass is valid for route: " + pass.getRoute().getRouteName() + " (Not valid for this bus route)";
        } else {
            result = VerificationResult.VALID;
            message = "Valid bus pass verified successfully.";
        }

        // Log the verification attempt
        if (assignedBus != null) {
            PassVerification verification = PassVerification.builder()
                    .pass(pass)
                    .conductor(conductor)
                    .bus(assignedBus)
                    .verificationResult(result)
                    .scanLatitude(request.getScanLatitude())
                    .scanLongitude(request.getScanLongitude())
                    .remarks(message)
                    .build();
            verificationRepository.save(verification);
        }

        return VerificationResponse.builder()
                .result(result)
                .message(message)
                .passNumber(pass.getPassNumber())
                .passengerName(pass.getPassenger() != null ? pass.getPassenger().getFullName() : "N/A")
                .passengerPhotoUrl(pass.getPassenger() != null ? pass.getPassenger().getProfilePhotoUrl() : null)
                .passCategory(pass.getApplication() != null && pass.getApplication().getPassType() != null && pass.getApplication().getPassType().getCategory() != null ? pass.getApplication().getPassType().getCategory().name() : "N/A")
                .routeCode(pass.getRoute() != null ? pass.getRoute().getRouteCode() : "N/A")
                .routeName(pass.getRoute() != null ? pass.getRoute().getRouteName() : "N/A")
                .sourceStop(pass.getSourceStop() != null ? pass.getSourceStop().getStopName() : "N/A")
                .destinationStop(pass.getDestinationStop() != null ? pass.getDestinationStop().getStopName() : "N/A")
                .startDate(pass.getStartDate())
                .expiryDate(pass.getExpiryDate())
                .scannedAt(LocalDateTime.now())
                .build();
    }

    // ==========================================
    // --- Admin Conductor Management Methods ---
    // ==========================================

    public List<ConductorDTO> getAllConductors() {
        return userRepository.findByRole(Role.ROLE_CONDUCTOR).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public ConductorDTO getConductorById(Long id) {
        User user = userRepository.findById(id)
                .filter(u -> u.getRole() == Role.ROLE_CONDUCTOR)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conductor not found with ID: " + id));
        return mapToDTO(user);
    }

    @Transactional
    public ConductorDTO createConductor(ConductorSaveRequest req) {
        String employeeId = req.getEmployeeId() != null ? req.getEmployeeId().trim().toUpperCase() : "";
        String username = req.getUsername() != null ? req.getUsername().trim().toLowerCase() : "";
        String email = req.getEmail() != null ? req.getEmail().trim().toLowerCase() : "";
        String phone = req.getPhoneNumber() != null ? req.getPhoneNumber().trim() : "";

        if (employeeId.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Employee ID is required");
        }
        if (username.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username is required");
        }
        if (req.getPassword() == null || req.getPassword().trim().length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at least 6 characters");
        }

        // Check uniqueness
        if (userRepository.existsByEmployeeId(employeeId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Employee ID already exists: " + employeeId);
        }
        if (userRepository.existsByUsername(username)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already exists: " + username);
        }
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered: " + email);
        }
        if (userRepository.existsByPhoneNumber(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Phone number already registered: " + phone);
        }

        User user = User.builder()
                .fullName(req.getFullName().trim())
                .employeeId(employeeId)
                .username(username)
                .email(email)
                .phoneNumber(phone)
                .passwordHash(passwordEncoder.encode(req.getPassword().trim()))
                .role(Role.ROLE_CONDUCTOR)
                .isActive(req.getIsActive() != null ? req.getIsActive() : true)
                .build();

        User savedUser = userRepository.save(user);

        // Assign initial duty if provided
        assignDutyIfRequested(savedUser, req);

        return mapToDTO(savedUser);
    }

    @Transactional
    public ConductorDTO updateConductor(Long id, ConductorSaveRequest req) {
        User user = userRepository.findById(id)
                .filter(u -> u.getRole() == Role.ROLE_CONDUCTOR)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conductor not found with ID: " + id));

        String employeeId = req.getEmployeeId() != null ? req.getEmployeeId().trim().toUpperCase() : "";
        String username = req.getUsername() != null ? req.getUsername().trim().toLowerCase() : "";
        String email = req.getEmail() != null ? req.getEmail().trim().toLowerCase() : "";
        String phone = req.getPhoneNumber() != null ? req.getPhoneNumber().trim() : "";

        // Check uniqueness if changed
        if (!employeeId.equalsIgnoreCase(user.getEmployeeId()) && userRepository.existsByEmployeeId(employeeId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Employee ID already exists: " + employeeId);
        }
        if (!username.equalsIgnoreCase(user.getUsername()) && userRepository.existsByUsername(username)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already exists: " + username);
        }
        if (!email.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered: " + email);
        }
        if (!phone.equalsIgnoreCase(user.getPhoneNumber()) && userRepository.existsByPhoneNumber(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Phone number already registered: " + phone);
        }

        user.setFullName(req.getFullName().trim());
        user.setEmployeeId(employeeId);
        user.setUsername(username);
        user.setEmail(email);
        user.setPhoneNumber(phone);
        if (req.getIsActive() != null) {
            user.setIsActive(req.getIsActive());
        }

        if (req.getPassword() != null && !req.getPassword().trim().isEmpty()) {
            if (req.getPassword().trim().length() < 6) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at least 6 characters");
            }
            user.setPasswordHash(passwordEncoder.encode(req.getPassword().trim()));
        }

        User updatedUser = userRepository.save(user);

        // Assign duty if requested
        assignDutyIfRequested(updatedUser, req);

        return mapToDTO(updatedUser);
    }

    @Transactional
    public void toggleStatus(Long id, Boolean active) {
        User user = userRepository.findById(id)
                .filter(u -> u.getRole() == Role.ROLE_CONDUCTOR)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conductor not found with ID: " + id));
        user.setIsActive(active != null ? active : !Boolean.TRUE.equals(user.getIsActive()));
        userRepository.save(user);
    }

    @Transactional
    public void resetPassword(Long id, String newPassword) {
        if (newPassword == null || newPassword.trim().length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must be at least 6 characters");
        }
        User user = userRepository.findById(id)
                .filter(u -> u.getRole() == Role.ROLE_CONDUCTOR)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conductor not found with ID: " + id));
        user.setPasswordHash(passwordEncoder.encode(newPassword.trim()));
        userRepository.save(user);
    }

    public List<ConductorAssignment> getDutyHistory(Long conductorId) {
        return assignmentRepository.findByConductorIdOrderByAssignedDateDesc(conductorId);
    }

    @Transactional
    public void deleteConductor(Long id) {
        User user = userRepository.findById(id)
                .filter(u -> u.getRole() == Role.ROLE_CONDUCTOR)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conductor not found with ID: " + id));

        // Delete duty assignments first
        List<ConductorAssignment> duties = assignmentRepository.findByConductorIdOrderByAssignedDateDesc(id);
        if (!duties.isEmpty()) {
            assignmentRepository.deleteAll(duties);
        }

        userRepository.delete(user);
    }

    private void assignDutyIfRequested(User conductor, ConductorSaveRequest req) {
        if (req.getBusId() != null && req.getRouteId() != null) {
            Bus bus = busRepository.findById(req.getBusId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bus not found with ID: " + req.getBusId()));
            Route route = routeRepository.findById(req.getRouteId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Route not found with ID: " + req.getRouteId()));

            LocalDate dutyDate = req.getDutyDate() != null ? req.getDutyDate() : LocalDate.now(IST_ZONE);
            ShiftType shift = req.getShift() != null ? req.getShift() : ShiftType.MORNING;

            ConductorAssignment assignment = ConductorAssignment.builder()
                    .conductor(conductor)
                    .bus(bus)
                    .route(route)
                    .assignedDate(dutyDate)
                    .shift(shift)
                    .status("ACTIVE")
                    .build();

            assignmentRepository.save(assignment);
        }
    }

    private ConductorDTO mapToDTO(User user) {
        Optional<ConductorAssignment> dutyOpt = getMyDuty(user.getId());

        ConductorDTO.ConductorDTOBuilder builder = ConductorDTO.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .employeeId(user.getEmployeeId())
                .username(user.getUsername())
                .phoneNumber(user.getPhoneNumber())
                .email(user.getEmail())
                .isActive(user.getIsActive())
                .createdAt(user.getCreatedAt());

        if (dutyOpt.isPresent()) {
            ConductorAssignment ca = dutyOpt.get();
            if (ca.getBus() != null) {
                builder.currentBusId(ca.getBus().getId());
                builder.currentBusNumber(ca.getBus().getBusNumber());
                builder.currentBusType(ca.getBus().getBusType() != null ? ca.getBus().getBusType().name() : null);
            }
            if (ca.getRoute() != null) {
                builder.currentRouteId(ca.getRoute().getId());
                builder.currentRouteName(ca.getRoute().getRouteName());
                builder.currentRouteCode(ca.getRoute().getRouteCode());
            }
            builder.currentShift(ca.getShift());
            builder.currentDutyDate(ca.getAssignedDate());
            builder.currentDutyStatus(ca.getStatus());
        }

        return builder.build();
    }
}
