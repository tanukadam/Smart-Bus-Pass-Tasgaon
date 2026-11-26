package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.dto.AuthResponse;
import com.tasgaon.smartbuspass.dto.ConductorRegisterRequest;
import com.tasgaon.smartbuspass.dto.ForgotPasswordRequest;
import com.tasgaon.smartbuspass.repository.UserRepository;
import com.tasgaon.smartbuspass.service.AuthService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AuthControllerTest {

    @Mock
    private AuthService authService;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private AuthController authController;

    @Test
    @DisplayName("POST /api/v1/auth/register/conductor successfully registers active conductor")
    void testRegisterConductorSuccess() {
        ConductorRegisterRequest req = ConductorRegisterRequest.builder()
                .fullName("Rajesh Conductor")
                .employeeId("COND101")
                .username("rajesh_cond")
                .phoneNumber("9822123456")
                .email("rajesh@tasgaonbus.com")
                .password("securePass123")
                .confirmPassword("securePass123")
                .build();

        AuthResponse mockResponse = AuthResponse.builder()
                .token("jwt-test-token-conductor")
                .tokenType("Bearer")
                .userId(10L)
                .fullName("Rajesh Conductor")
                .email("rajesh@tasgaonbus.com")
                .role("ROLE_CONDUCTOR")
                .employeeId("COND101")
                .username("rajesh_cond")
                .build();

        when(authService.registerConductor(any(ConductorRegisterRequest.class))).thenReturn(mockResponse);

        ResponseEntity<AuthResponse> response = authController.registerConductor(req);

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("COND101", response.getBody().getEmployeeId());
        assertEquals("rajesh_cond", response.getBody().getUsername());
        assertEquals("ROLE_CONDUCTOR", response.getBody().getRole());
        assertEquals("jwt-test-token-conductor", response.getBody().getToken());
    }

    @Test
    @DisplayName("GET /api/v1/auth/register/conductor returns operational status instead of 404 No static resource")
    void testConductorRegistrationInfo() {
        ResponseEntity<Map<String, String>> response = authController.conductorRegistrationInfo();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("ACTIVE", response.getBody().get("status"));
        assertEquals("/api/v1/auth/register/conductor", response.getBody().get("endpoint"));
        assertEquals("POST", response.getBody().get("method"));
    }

    @Test
    @DisplayName("POST /api/v1/auth/forgot-password delegates to AuthService")
    void testForgotPassword() {
        ForgotPasswordRequest req = ForgotPasswordRequest.builder()
                .identifier("COND101")
                .role("CONDUCTOR")
                .build();

        when(authService.processForgotPassword(any(ForgotPasswordRequest.class)))
                .thenReturn(Map.of("status", "INFO", "message", "Assistance instructions"));

        ResponseEntity<Map<String, String>> response = authController.forgotPassword(req);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("INFO", response.getBody().get("status"));
    }
}
