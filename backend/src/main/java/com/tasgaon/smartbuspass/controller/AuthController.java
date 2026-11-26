package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.dto.AuthRequest;
import com.tasgaon.smartbuspass.dto.AuthResponse;
import com.tasgaon.smartbuspass.dto.ConductorRegisterRequest;
import com.tasgaon.smartbuspass.dto.ForgotPasswordRequest;
import com.tasgaon.smartbuspass.dto.RegisterRequest;
import com.tasgaon.smartbuspass.model.User;
import com.tasgaon.smartbuspass.repository.UserRepository;
import com.tasgaon.smartbuspass.security.CustomUserDetails;
import com.tasgaon.smartbuspass.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Slf4j
@RestController
@RequestMapping({"/api/v1/auth", "/api/auth"})
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:3000", "*"})
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    /**
     * Passenger self-registration endpoint.
     */
    @PostMapping({"/register", "/register/"})
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        log.info("Processing passenger registration for email: {}", request.getEmail());
        return new ResponseEntity<>(authService.register(request), HttpStatus.CREATED);
    }

    /**
     * Conductor self-registration endpoint.
     * Automatically assigns ROLE_CONDUCTOR and sets isActive = true.
     * Zero Admin approval required.
     */
    @PostMapping({"/register/conductor", "/register/conductor/", "/conductor/register"})
    public ResponseEntity<AuthResponse> registerConductor(@Valid @RequestBody ConductorRegisterRequest request) {
        log.info("Processing conductor registration for Employee ID: {}, Username: {}",
                request.getEmployeeId(), request.getUsername());
        AuthResponse response = authService.registerConductor(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    /**
     * Informational GET mapping to prevent 404 No static resource if accessed via browser or GET request.
     */
    @GetMapping({"/register/conductor", "/register/conductor/", "/conductor/register"})
    public ResponseEntity<Map<String, String>> conductorRegistrationInfo() {
        return ResponseEntity.ok(Map.of(
                "status", "ACTIVE",
                "endpoint", "/api/v1/auth/register/conductor",
                "method", "POST",
                "message", "Conductor self-registration API endpoint is operational. Submit a POST request with conductor registration JSON payload to register."
        ));
    }

    /**
     * Password recovery endpoint.
     */
    @PostMapping({"/forgot-password", "/forgot-password/"})
    public ResponseEntity<Map<String, String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        log.info("Processing password recovery request for identifier: {}", request.getIdentifier());
        return ResponseEntity.ok(authService.processForgotPassword(request));
    }

    /**
     * Multi-role authentication login endpoint.
     * Supports Email, Phone, Conductor Employee ID, or Conductor Username.
     */
    @PostMapping({"/login", "/login/"})
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AuthRequest request) {
        log.info("Authenticating user with identifier: {}", request.getUsername());
        return ResponseEntity.ok(authService.login(request));
    }

    /**
     * Retrieve authenticated user profile.
     */
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Not authenticated"));
        }
        User user = userDetails.getUser();
        return ResponseEntity.ok(Map.of(
                "userId", user.getId(),
                "fullName", user.getFullName(),
                "email", user.getEmail(),
                "phoneNumber", user.getPhoneNumber(),
                "role", user.getRole().name(),
                "employeeId", user.getEmployeeId() != null ? user.getEmployeeId() : "",
                "username", user.getUsername() != null ? user.getUsername() : "",
                "villageName", user.getVillage() != null ? user.getVillage().getVillageName() : null,
                "aadharNumber", user.getAadharNumber() != null ? user.getAadharNumber() : ""
        ));
    }
}
