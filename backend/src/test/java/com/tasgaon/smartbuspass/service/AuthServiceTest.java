package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.AuthRequest;
import com.tasgaon.smartbuspass.dto.AuthResponse;
import com.tasgaon.smartbuspass.dto.ConductorRegisterRequest;
import com.tasgaon.smartbuspass.dto.ForgotPasswordRequest;
import com.tasgaon.smartbuspass.model.Role;
import com.tasgaon.smartbuspass.model.User;
import com.tasgaon.smartbuspass.repository.UserRepository;
import com.tasgaon.smartbuspass.repository.VillageRepository;
import com.tasgaon.smartbuspass.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private VillageRepository villageRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider tokenProvider;

    @InjectMocks
    private AuthService authService;

    private ConductorRegisterRequest validConductorRequest;

    @BeforeEach
    void setUp() {
        validConductorRequest = ConductorRegisterRequest.builder()
                .fullName("Rajesh Pawar")
                .employeeId("COND101")
                .username("rajesh_cond")
                .phoneNumber("9876543299")
                .email("rajesh.pawar@tasgaonbus.com")
                .password("securePass123")
                .confirmPassword("securePass123")
                .build();
    }

    @Test
    @DisplayName("Conductor Registration: Successfully creates ACTIVE account without admin approval")
    void testRegisterConductor_Success_InstantlyActive() {
        when(userRepository.existsByEmployeeId("COND101")).thenReturn(false);
        when(userRepository.existsByUsername("rajesh_cond")).thenReturn(false);
        when(userRepository.existsByEmail("rajesh.pawar@tasgaonbus.com")).thenReturn(false);
        when(userRepository.existsByPhoneNumber("9876543299")).thenReturn(false);
        when(passwordEncoder.encode("securePass123")).thenReturn("$2a$12$hashedPassword");

        User savedUser = User.builder()
                .id(55L)
                .fullName("Rajesh Pawar")
                .employeeId("COND101")
                .username("rajesh_cond")
                .email("rajesh.pawar@tasgaonbus.com")
                .phoneNumber("9876543299")
                .role(Role.ROLE_CONDUCTOR)
                .isActive(true)
                .build();

        when(userRepository.save(any(User.class))).thenReturn(savedUser);
        when(tokenProvider.generateTokenFromUsernameAndRole(anyString(), anyString(), anyLong())).thenReturn("mock-jwt-token");

        AuthResponse response = authService.registerConductor(validConductorRequest);

        assertNotNull(response);
        assertEquals("COND101", response.getEmployeeId());
        assertEquals("rajesh_cond", response.getUsername());
        assertEquals("ROLE_CONDUCTOR", response.getRole());
        assertEquals("mock-jwt-token", response.getToken());

        verify(userRepository).save(argThat(user ->
                Boolean.TRUE.equals(user.getIsActive()) &&
                user.getRole() == Role.ROLE_CONDUCTOR &&
                "COND101".equals(user.getEmployeeId()) &&
                "rajesh_cond".equals(user.getUsername())
        ));
    }

    @Test
    @DisplayName("Conductor Registration: Fails when passwords do not match")
    void testRegisterConductor_MismatchedPasswords_ThrowsException() {
        validConductorRequest.setConfirmPassword("differentPassword");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                authService.registerConductor(validConductorRequest));

        assertTrue(ex.getMessage().contains("Passwords do not match"));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Conductor Registration: Rejects duplicate Employee ID")
    void testRegisterConductor_DuplicateEmployeeId_ThrowsException() {
        when(userRepository.existsByEmployeeId("COND101")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                authService.registerConductor(validConductorRequest));

        assertTrue(ex.getMessage().contains("Employee ID already registered"));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Conductor Registration: Rejects duplicate Username")
    void testRegisterConductor_DuplicateUsername_ThrowsException() {
        when(userRepository.existsByEmployeeId("COND101")).thenReturn(false);
        when(userRepository.existsByUsername("rajesh_cond")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                authService.registerConductor(validConductorRequest));

        assertTrue(ex.getMessage().contains("Username already taken"));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Forgot Password: Secure message without leaking credentials")
    void testForgotPassword_ReturnsConfigurationNotice() {
        ForgotPasswordRequest req = ForgotPasswordRequest.builder()
                .identifier("COND001")
                .build();

        Map<String, String> result = authService.processForgotPassword(req);

        assertNotNull(result);
        assertEquals("INFO", result.get("status"));
        assertTrue(result.get("message").contains("Tasgaon Bus Depot Administration"));
    }

    @Test
    @DisplayName("Login: Passenger with Email successfully authenticates")
    void testLogin_PassengerWithEmail_Success() {
        User passenger = User.builder()
                .id(1L)
                .email("passenger@tasgaonbus.com")
                .phoneNumber("9876543212")
                .passwordHash("$2a$12$e0MYzXy6Dk91R9JgN0q58eN4pZ1oXyM9012345678901234567890")
                .role(Role.ROLE_PASSENGER)
                .isActive(true)
                .build();

        when(userRepository.findByEmailIgnoreCase("passenger@tasgaonbus.com")).thenReturn(Optional.of(passenger));
        when(passwordEncoder.matches("password123", passenger.getPasswordHash())).thenReturn(true);
        when(tokenProvider.generateToken(any(Authentication.class))).thenReturn("jwt-passenger-token");

        AuthRequest req = AuthRequest.builder()
                .username("passenger@tasgaonbus.com")
                .password("password123")
                .role("PASSENGER")
                .build();

        AuthResponse resp = authService.login(req);

        assertNotNull(resp);
        assertEquals("ROLE_PASSENGER", resp.getRole());
        assertEquals("jwt-passenger-token", resp.getToken());
    }

    @Test
    @DisplayName("Login: Conductor with Employee ID successfully authenticates")
    void testLogin_ConductorWithEmployeeId_Success() {
        User conductor = User.builder()
                .id(2L)
                .email("cond001@tasgaonbus.com")
                .employeeId("COND001")
                .username("cond001")
                .passwordHash("$2a$12$e0MYzXy6Dk91R9JgN0q58eN4pZ1oXyM9012345678901234567890")
                .role(Role.ROLE_CONDUCTOR)
                .isActive(true)
                .build();

        when(userRepository.findByEmployeeIdIgnoreCase("COND001")).thenReturn(Optional.of(conductor));
        when(passwordEncoder.matches("password123", conductor.getPasswordHash())).thenReturn(true);
        when(tokenProvider.generateToken(any(Authentication.class))).thenReturn("jwt-conductor-token");

        AuthRequest req = AuthRequest.builder()
                .username("COND001")
                .password("password123")
                .role("CONDUCTOR")
                .build();

        AuthResponse resp = authService.login(req);

        assertNotNull(resp);
        assertEquals("COND001", resp.getEmployeeId());
        assertEquals("ROLE_CONDUCTOR", resp.getRole());
        assertEquals("jwt-conductor-token", resp.getToken());
    }

    @Test
    @DisplayName("Login: Admin login preserves existing admin credentials")
    void testLogin_Admin_Success() {
        User admin = User.builder()
                .id(3L)
                .email("admin@tasgaonbus.com")
                .passwordHash("$2a$12$e0MYzXy6Dk91R9JgN0q58eN4pZ1oXyM9012345678901234567890")
                .role(Role.ROLE_ADMIN)
                .isActive(true)
                .build();

        when(userRepository.findByEmailIgnoreCase("admin@tasgaonbus.com")).thenReturn(Optional.of(admin));
        when(passwordEncoder.matches("password123", admin.getPasswordHash())).thenReturn(true);
        when(tokenProvider.generateToken(any(Authentication.class))).thenReturn("jwt-admin-token");

        AuthRequest req = AuthRequest.builder()
                .username("admin@tasgaonbus.com")
                .password("password123")
                .role("ADMIN")
                .build();

        AuthResponse resp = authService.login(req);

        assertNotNull(resp);
        assertEquals("ROLE_ADMIN", resp.getRole());
        assertEquals("jwt-admin-token", resp.getToken());
    }

    @Test
    @DisplayName("Login: Password mismatch throws BadCredentialsException")
    void testLogin_PasswordMismatch_ThrowsBadCredentials() {
        User user = User.builder()
                .id(4L)
                .email("passenger@tasgaonbus.com")
                .passwordHash("$2a$12$e0MYzXy6Dk91R9JgN0q58eN4pZ1oXyM9012345678901234567890")
                .role(Role.ROLE_PASSENGER)
                .isActive(true)
                .build();

        when(userRepository.findByEmailIgnoreCase("passenger@tasgaonbus.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongPassword", user.getPasswordHash())).thenReturn(false);

        AuthRequest req = AuthRequest.builder()
                .username("passenger@tasgaonbus.com")
                .password("wrongPassword")
                .role("PASSENGER")
                .build();

        assertThrows(BadCredentialsException.class, () -> authService.login(req));
    }

    @Test
    @DisplayName("Login: Inactive account throws DisabledException")
    void testLogin_InactiveAccount_ThrowsDisabledException() {
        User inactiveUser = User.builder()
                .id(5L)
                .email("inactive@tasgaonbus.com")
                .passwordHash("$2a$12$e0MYzXy6Dk91R9JgN0q58eN4pZ1oXyM9012345678901234567890")
                .role(Role.ROLE_PASSENGER)
                .isActive(false)
                .build();

        when(userRepository.findByEmailIgnoreCase("inactive@tasgaonbus.com")).thenReturn(Optional.of(inactiveUser));

        AuthRequest req = AuthRequest.builder()
                .username("inactive@tasgaonbus.com")
                .password("password123")
                .role("PASSENGER")
                .build();

        DisabledException ex = assertThrows(DisabledException.class, () -> authService.login(req));
        assertTrue(ex.getMessage().contains("deactivated"));
    }

    @Test
    @DisplayName("Login: Role mismatch (e.g. Passenger trying Conductor portal) throws BadCredentialsException")
    void testLogin_RoleMismatch_ThrowsBadCredentials() {
        User passenger = User.builder()
                .id(6L)
                .email("passenger@tasgaonbus.com")
                .role(Role.ROLE_PASSENGER)
                .isActive(true)
                .build();

        when(userRepository.findByEmployeeIdIgnoreCase("passenger@tasgaonbus.com")).thenReturn(Optional.empty());
        when(userRepository.findByUsernameIgnoreCase("passenger@tasgaonbus.com")).thenReturn(Optional.empty());
        when(userRepository.findByEmailIgnoreCase("passenger@tasgaonbus.com")).thenReturn(Optional.of(passenger));

        AuthRequest req = AuthRequest.builder()
                .username("passenger@tasgaonbus.com")
                .password("password123")
                .role("CONDUCTOR")
                .build();

        assertThrows(BadCredentialsException.class, () -> authService.login(req));
    }

    @Test
    @DisplayName("Login: Unregistered identifier throws BadCredentialsException")
    void testLogin_UserNotFound_ThrowsBadCredentials() {
        when(userRepository.findByEmailIgnoreCase("unknown@tasgaonbus.com")).thenReturn(Optional.empty());
        when(userRepository.findByPhoneNumber("unknown@tasgaonbus.com")).thenReturn(Optional.empty());
        when(userRepository.findByUsernameIgnoreCase("unknown@tasgaonbus.com")).thenReturn(Optional.empty());

        AuthRequest req = AuthRequest.builder()
                .username("unknown@tasgaonbus.com")
                .password("password123")
                .role("PASSENGER")
                .build();

        assertThrows(BadCredentialsException.class, () -> authService.login(req));
    }

    @Test
    @DisplayName("Login: Legacy unhashed password matches, is upgraded to BCrypt and saved")
    void testLogin_LegacyPlaintext_UpgradedToBcrypt() {
        User legacyUser = User.builder()
                .id(7L)
                .email("legacy@tasgaonbus.com")
                .passwordHash("password123") // Plaintext legacy password
                .role(Role.ROLE_PASSENGER)
                .isActive(true)
                .build();

        when(userRepository.findByEmailIgnoreCase("legacy@tasgaonbus.com")).thenReturn(Optional.of(legacyUser));
        when(passwordEncoder.encode("password123")).thenReturn("$2a$12$newBcryptHashCreated");
        when(tokenProvider.generateToken(any(Authentication.class))).thenReturn("jwt-token-upgraded");

        AuthRequest req = AuthRequest.builder()
                .username("legacy@tasgaonbus.com")
                .password("password123")
                .role("PASSENGER")
                .build();

        AuthResponse resp = authService.login(req);

        assertNotNull(resp);
        assertEquals("jwt-token-upgraded", resp.getToken());
        // Verify password was upgraded to BCrypt and saved
        verify(userRepository).save(argThat(u -> "$2a$12$newBcryptHashCreated".equals(u.getPasswordHash())));
    }

    @Test
    @DisplayName("Login: Conductor with identifier 'ramesh' successfully authenticates")
    void testLogin_ConductorWithIdentifierRamesh_Success() {
        User rameshConductor = User.builder()
                .id(12L)
                .email("cond002@tasgaonbus.com")
                .employeeId("COND002")
                .username("ramesh")
                .fullName("Ramesh Shinde (COND002)")
                .passwordHash("$2a$12$e0MYzXy6Dk91R9JgN0q58eN4pZ1oXyM9012345678901234567890")
                .role(Role.ROLE_CONDUCTOR)
                .isActive(true)
                .build();

        when(userRepository.findByEmployeeIdIgnoreCase("ramesh")).thenReturn(Optional.empty());
        when(userRepository.findByUsernameIgnoreCase("ramesh")).thenReturn(Optional.of(rameshConductor));
        when(passwordEncoder.matches("password123", rameshConductor.getPasswordHash())).thenReturn(true);
        when(tokenProvider.generateToken(any(Authentication.class))).thenReturn("jwt-ramesh-token");

        AuthRequest req = AuthRequest.builder()
                .username("ramesh")
                .password("password123")
                .role("CONDUCTOR")
                .build();

        AuthResponse resp = authService.login(req);

        assertNotNull(resp);
        assertEquals("COND002", resp.getEmployeeId());
        assertEquals("ramesh", resp.getUsername());
        assertEquals("ROLE_CONDUCTOR", resp.getRole());
        assertEquals("jwt-ramesh-token", resp.getToken());
    }

    @Test
    @DisplayName("Login: Admin with identifier 'admin@yatrapass.com' successfully authenticates")
    void testLogin_AdminWithYatrapass_Success() {
        User yatrapassAdmin = User.builder()
                .id(15L)
                .email("admin@yatrapass.com")
                .username("yatrapass_admin")
                .fullName("YatraPass Admin")
                .passwordHash("$2a$12$e0MYzXy6Dk91R9JgN0q58eN4pZ1oXyM9012345678901234567890")
                .role(Role.ROLE_ADMIN)
                .isActive(true)
                .build();

        when(userRepository.findByEmailIgnoreCase("admin@yatrapass.com")).thenReturn(Optional.of(yatrapassAdmin));
        when(passwordEncoder.matches("password123", yatrapassAdmin.getPasswordHash())).thenReturn(true);
        when(tokenProvider.generateToken(any(Authentication.class))).thenReturn("jwt-admin-token");

        AuthRequest req = AuthRequest.builder()
                .username("admin@yatrapass.com")
                .password("password123")
                .role("ADMIN")
                .build();

        AuthResponse resp = authService.login(req);

        assertNotNull(resp);
        assertEquals("admin@yatrapass.com", resp.getEmail());
        assertEquals("ROLE_ADMIN", resp.getRole());
        assertEquals("jwt-admin-token", resp.getToken());
    }

    @Test
    @DisplayName("Login: Passenger with identifier 'sanikapatil12@gmail.com' successfully authenticates")
    void testLogin_PassengerWithSanikaPatil_Success() {
        User sanikaPassenger = User.builder()
                .id(20L)
                .email("sanikapatil12@gmail.com")
                .fullName("Sanika Patil")
                .phoneNumber("9876543288")
                .passwordHash("$2a$12$e0MYzXy6Dk91R9JgN0q58eN4pZ1oXyM9012345678901234567890")
                .role(Role.ROLE_PASSENGER)
                .isActive(true)
                .build();

        when(userRepository.findByEmailIgnoreCase("sanikapatil12@gmail.com")).thenReturn(Optional.of(sanikaPassenger));
        when(passwordEncoder.matches("password123", sanikaPassenger.getPasswordHash())).thenReturn(true);
        when(tokenProvider.generateToken(any(Authentication.class))).thenReturn("jwt-sanika-token");

        AuthRequest req = AuthRequest.builder()
                .username("sanikapatil12@gmail.com")
                .password("password123")
                .role("PASSENGER")
                .build();

        AuthResponse resp = authService.login(req);

        assertNotNull(resp);
        assertEquals("sanikapatil12@gmail.com", resp.getEmail());
        assertEquals("ROLE_PASSENGER", resp.getRole());
        assertEquals("jwt-sanika-token", resp.getToken());
    }
}
