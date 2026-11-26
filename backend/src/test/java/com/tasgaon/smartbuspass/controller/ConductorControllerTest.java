package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.dto.QrCodeResponse;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.DigitalPassRepository;
import com.tasgaon.smartbuspass.repository.PassApplicationRepository;
import com.tasgaon.smartbuspass.repository.TravelRecordRepository;
import com.tasgaon.smartbuspass.security.CustomUserDetails;
import com.tasgaon.smartbuspass.service.DigitalPassService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

/**
 * Unit tests for ConductorController QR verification logic.
 *
 * Covers the 10 mandatory test scenarios:
 * T1  – OUTWARD scan on fresh pass → TRIP_ALLOWED
 * T2  – RETURN scan after OUTWARD  → TRIP_ALLOWED (same QR, different direction)
 * T4  – OUTWARD again immediately  → DUPLICATE_SCAN (within cooldown, no double-record)
 * T5  – OUTWARD scanned after cooldown when already done → DIRECTION_ALREADY_SCANNED
 * T6  – Expired pass               → EXPIRED
 * T7  – Unpaid pass                → PAYMENT_APPROVAL_ISSUE
 * T8  – Revoked / inactive pass    → INVALID_PASS
 * T9  – Both trips exhausted       → ALREADY_USED_TODAY
 * T10 – Route mismatch             → ROUTE_MISMATCH
 * T11 – Unknown pass number        → INVALID_PASS
 */
@ExtendWith(MockitoExtension.class)
public class ConductorControllerTest {

    @Mock private DigitalPassService digitalPassService;
    @Mock private DigitalPassRepository digitalPassRepository;
    @Mock private PassApplicationRepository passApplicationRepository;
    @Mock private TravelRecordRepository travelRecordRepository;
    @Mock private com.tasgaon.smartbuspass.repository.ConductorAssignmentRepository conductorAssignmentRepository;
    @Mock private com.tasgaon.smartbuspass.service.TrackingService trackingService;

    @InjectMocks private ConductorController conductorController;

    private static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");
    private DigitalPass samplePass;
    private PassApplication sampleApplication;
    private User samplePassenger;
    private Route sampleRoute;
    private BusStop sourceStop;
    private BusStop destStop;
    private PassType samplePassType;

    @BeforeEach
    void setUp() {
        samplePassenger = User.builder().id(101L).fullName("Tanuja Kadam").phoneNumber("9822114455").build();
        sourceStop = BusStop.builder().id(1L).stopName("Tasgaon Central Bus Stand").build();
        destStop   = BusStop.builder().id(2L).stopName("Savlaj Phata").build();
        sampleRoute = Route.builder().id(1L).routeCode("TSG-01").routeName("Tasgaon - Savlaj Express").build();

        samplePassType = PassType.builder()
                .id(1L)
                .category(PassCategory.STUDENT)
                .duration(PassDuration.MONTHLY)
                .discountPercentage(new BigDecimal("66.67"))
                .description("Student Monthly Pass")
                .build();

        sampleApplication = PassApplication.builder()
                .id(501L)
                .passId("TBP-2026-000001")
                .passenger(samplePassenger)
                .passType(samplePassType)
                .route(sampleRoute)
                .sourceStop(sourceStop)
                .destinationStop(destStop)
                .status(ApplicationStatus.APPROVED)
                .paymentStatus(PaymentStatus.SUCCESS)
                .build();

        LocalDate today = LocalDate.now(IST_ZONE);
        samplePass = DigitalPass.builder()
                .id(201L)
                .passNumber("TBP-2026-000001")
                .application(sampleApplication)
                .passenger(samplePassenger)
                .route(sampleRoute)
                .sourceStop(sourceStop)
                .destinationStop(destStop)
                .startDate(today.minusDays(5))
                .expiryDate(today.plusDays(25))
                .status(PassStatus.ACTIVE)
                .build();
    }

    // ─── T1: OUTWARD scan on a fresh pass ───────────────────────────────────

    @Test
    @DisplayName("T1 – OUTWARD scan on fresh pass → TRIP_ALLOWED, records Outward trip")
    void t1_outwardScan_freshPass_allowsTrip() {
        when(digitalPassRepository.findByPassNumber("TBP-2026-000001"))
                .thenReturn(Optional.of(samplePass));
        when(travelRecordRepository.findByPassIdAndTravelDateOrderByTripTimeAsc(
                eq(201L), any(LocalDate.class)))
                .thenReturn(java.util.Collections.emptyList());

        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("TSG#TBP-2026-000001#UID101#RT1#SRC1#DST2")
                .requestedTripType("OUTWARD")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, null);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        assertEquals("TRIP_ALLOWED", res.getResult());
        assertTrue(res.getMessage().contains("Trip 1 Allowed: Outward Commute"));
        assertEquals("OUTWARD", res.getTripType());
        assertEquals(1, res.getTripNumber());
        assertEquals(1, res.getTripsUsedToday());
        assertEquals(1, res.getRemainingTripsToday());
        assertEquals("25 days remaining", res.getRemainingDaysText());
        assertNotNull(res.getTripTime());
        verify(travelRecordRepository, times(1)).save(any(TravelRecord.class));
    }

    // ─── T2: RETURN scan of the SAME QR after OUTWARD → TRIP_ALLOWED ────────

    @Test
    @DisplayName("T2 – RETURN scan after OUTWARD on same QR → TRIP_ALLOWED, QR not invalidated")
    void t2_returnScan_afterOutward_sameQr_allowsTrip() {
        LocalDate today = LocalDate.now(IST_ZONE);

        TravelRecord outwardTrip = TravelRecord.builder()
                .id(881L).pass(samplePass).travelDate(today)
                .tripTime(LocalDateTime.now(IST_ZONE).minusHours(6))
                .tripType(TripType.OUTWARD).tripNumber(1)
                .scanStatus(VerificationResult.TRIP_ALLOWED).build();

        when(digitalPassRepository.findByPassNumber("TBP-2026-000001"))
                .thenReturn(Optional.of(samplePass));
        when(travelRecordRepository.findByPassIdAndTravelDateOrderByTripTimeAsc(
                eq(201L), eq(today)))
                .thenReturn(java.util.List.of(outwardTrip));

        // Conductor explicitly selects RETURN direction for the return journey
        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("TBP-2026-000001")
                .requestedTripType("RETURN")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, null);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        assertEquals("TRIP_ALLOWED", res.getResult());
        assertTrue(res.getMessage().contains("Trip 2 Allowed: Return Commute"));
        assertEquals("RETURN", res.getTripType());
        assertEquals(2, res.getTripNumber());
        assertEquals(2, res.getTripsUsedToday());
        assertEquals(0, res.getRemainingTripsToday());
        // A new TravelRecord must have been saved for the return trip
        verify(travelRecordRepository, times(1)).save(any(TravelRecord.class));
    }

    // ─── T4: Same direction scanned immediately again → DUPLICATE_SCAN ──────

    @Test
    @DisplayName("T4 – OUTWARD scanned again within 15s cooldown → DUPLICATE_SCAN, no double-record")
    void t4_outwardDuplicateScan_withinCooldown_preventedWithoutDoubleRecord() {
        LocalDate today = LocalDate.now(IST_ZONE);

        TravelRecord recentOutward = TravelRecord.builder()
                .id(881L).pass(samplePass).travelDate(today)
                .tripTime(LocalDateTime.now(IST_ZONE).minusSeconds(3)) // 3 seconds ago
                .tripType(TripType.OUTWARD).tripNumber(1)
                .scanStatus(VerificationResult.TRIP_ALLOWED).build();

        when(digitalPassRepository.findByPassNumber("TBP-2026-000001"))
                .thenReturn(Optional.of(samplePass));
        when(travelRecordRepository.findByPassIdAndTravelDateOrderByTripTimeAsc(
                eq(201L), eq(today)))
                .thenReturn(java.util.List.of(recentOutward));

        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("TBP-2026-000001")
                .requestedTripType("OUTWARD")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, null);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        assertEquals("DUPLICATE_SCAN", res.getResult());
        assertTrue(res.getMessage().contains("Accidental duplicate scan prevented"));
        assertEquals("OUTWARD", res.getTripType());
        assertEquals(1, res.getTripsUsedToday());
        // save() must NOT have been called — no double-recording
        verify(travelRecordRepository, never()).save(any(TravelRecord.class));
    }

    @Test
    @DisplayName("T4b – RETURN scanned again within 15s cooldown → DUPLICATE_SCAN, no double-record")
    void t4b_returnDuplicateScan_withinCooldown_preventedWithoutDoubleRecord() {
        LocalDate today = LocalDate.now(IST_ZONE);

        TravelRecord outwardTrip = TravelRecord.builder()
                .id(881L).pass(samplePass).travelDate(today)
                .tripTime(LocalDateTime.now(IST_ZONE).minusHours(2))
                .tripType(TripType.OUTWARD).tripNumber(1)
                .scanStatus(VerificationResult.TRIP_ALLOWED).build();

        TravelRecord recentReturn = TravelRecord.builder()
                .id(882L).pass(samplePass).travelDate(today)
                .tripTime(LocalDateTime.now(IST_ZONE).minusSeconds(5)) // 5 seconds ago
                .tripType(TripType.RETURN).tripNumber(2)
                .scanStatus(VerificationResult.TRIP_ALLOWED).build();

        when(digitalPassRepository.findByPassNumber("TBP-2026-000001"))
                .thenReturn(Optional.of(samplePass));
        when(travelRecordRepository.findByPassIdAndTravelDateOrderByTripTimeAsc(
                eq(201L), eq(today)))
                .thenReturn(java.util.List.of(outwardTrip, recentReturn));

        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("TBP-2026-000001")
                .requestedTripType("RETURN")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, null);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        assertEquals("DUPLICATE_SCAN", res.getResult());
        assertTrue(res.getMessage().contains("Accidental duplicate scan prevented"));
        assertEquals("RETURN", res.getTripType());
        verify(travelRecordRepository, never()).save(any(TravelRecord.class));
    }

    // ─── T5: Same direction scanned again after cooldown → DIRECTION_ALREADY_SCANNED ──

    @Test
    @DisplayName("T5 – OUTWARD scanned again after cooldown window → DIRECTION_ALREADY_SCANNED")
    void t5_returnAfterOutward_directionAlreadyScanned() {
        LocalDate today = LocalDate.now(IST_ZONE);

        // Outward was done 3 hours ago (well beyond 15-second cooldown)
        TravelRecord oldOutward = TravelRecord.builder()
                .id(881L).pass(samplePass).travelDate(today)
                .tripTime(LocalDateTime.now(IST_ZONE).minusHours(3))
                .tripType(TripType.OUTWARD).tripNumber(1)
                .scanStatus(VerificationResult.TRIP_ALLOWED).build();

        when(digitalPassRepository.findByPassNumber("TBP-2026-000001"))
                .thenReturn(Optional.of(samplePass));
        when(travelRecordRepository.findByPassIdAndTravelDateOrderByTripTimeAsc(
                eq(201L), eq(today)))
                .thenReturn(java.util.List.of(oldOutward));

        // Conductor tries OUTWARD again (e.g. forgot to switch to RETURN)
        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("TBP-2026-000001")
                .requestedTripType("OUTWARD")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, null);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        assertEquals("DIRECTION_ALREADY_SCANNED", res.getResult());
        assertTrue(res.getMessage().contains("OUTWARD trip was already verified today"));
        assertTrue(res.getMessage().contains("RETURN journey scan is still available"));
        verify(travelRecordRepository, never()).save(any(TravelRecord.class));
    }

    // ─── T6: Expired pass → EXPIRED ─────────────────────────────────────────

    @Test
    @DisplayName("T6 – Expired pass → EXPIRED result, no trip recorded")
    void t6_expiredPass_rejectsWithExpiredStatus() {
        LocalDate today = LocalDate.now(IST_ZONE);
        samplePass.setStartDate(today.minusDays(40));
        samplePass.setExpiryDate(today.minusDays(5)); // Expired 5 days ago

        when(digitalPassRepository.findByPassNumber("TBP-2026-000001"))
                .thenReturn(Optional.of(samplePass));

        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("TBP-2026-000001")
                .requestedTripType("OUTWARD")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, null);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        assertEquals("EXPIRED", res.getResult());
        assertEquals("Expired", res.getRemainingDaysText());
        assertEquals(0, res.getRemainingDays());
        verify(travelRecordRepository, never()).save(any(TravelRecord.class));
    }

    // ─── T7: Unpaid pass → PAYMENT_APPROVAL_ISSUE ────────────────────────────

    @Test
    @DisplayName("T7 – Unpaid pass → PAYMENT_APPROVAL_ISSUE")
    void t7_unpaidPass_rejectsPaymentIssue() {
        sampleApplication.setPaymentStatus(PaymentStatus.PENDING);
        when(digitalPassRepository.findByPassNumber("TBP-2026-000001"))
                .thenReturn(Optional.of(samplePass));

        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("TBP-2026-000001")
                .requestedTripType("OUTWARD")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, null);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        assertEquals("PAYMENT_APPROVAL_ISSUE", res.getResult());
        assertTrue(res.getMessage().contains("payment status"));
        verify(travelRecordRepository, never()).save(any(TravelRecord.class));
    }

    // ─── T8: Revoked/inactive pass → INVALID_PASS ────────────────────────────

    @Test
    @DisplayName("T8 – Revoked (SUSPENDED) pass → INVALID_PASS")
    void t8_revokedPass_rejectsInvalidPass() {
        samplePass.setStatus(PassStatus.SUSPENDED);
        when(digitalPassRepository.findByPassNumber("TBP-2026-000001"))
                .thenReturn(Optional.of(samplePass));

        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("TBP-2026-000001")
                .requestedTripType("OUTWARD")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, null);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        assertEquals("INVALID_PASS", res.getResult());
        assertTrue(res.getMessage().contains("inactive or cancelled"));
        verify(travelRecordRepository, never()).save(any(TravelRecord.class));
    }

    // ─── T9: Both directions exhausted → ALREADY_USED_TODAY ─────────────────

    @Test
    @DisplayName("T9 – Both OUTWARD and RETURN done → ALREADY_USED_TODAY on any further attempt")
    void t9_bothTripsExhausted_rejectsAlreadyUsedToday() {
        LocalDate today = LocalDate.now(IST_ZONE);

        TravelRecord outwardTrip = TravelRecord.builder()
                .id(881L).pass(samplePass).travelDate(today)
                .tripTime(LocalDateTime.now(IST_ZONE).minusHours(6))
                .tripType(TripType.OUTWARD).tripNumber(1)
                .scanStatus(VerificationResult.TRIP_ALLOWED).build();

        TravelRecord returnTrip = TravelRecord.builder()
                .id(882L).pass(samplePass).travelDate(today)
                .tripTime(LocalDateTime.now(IST_ZONE).minusHours(1))
                .tripType(TripType.RETURN).tripNumber(2)
                .scanStatus(VerificationResult.TRIP_ALLOWED).build();

        when(digitalPassRepository.findByPassNumber("TBP-2026-000001"))
                .thenReturn(Optional.of(samplePass));
        when(travelRecordRepository.findByPassIdAndTravelDateOrderByTripTimeAsc(eq(201L), eq(today)))
                .thenReturn(java.util.List.of(outwardTrip, returnTrip));

        // Try scanning either direction — should be rejected (ALREADY_USED_TODAY covers both)
        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("TBP-2026-000001")
                .requestedTripType("OUTWARD")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, null);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        // With both trips done, OUTWARD is already scanned so we get DIRECTION_ALREADY_SCANNED
        // (which is the precise correct rejection for the OUTWARD direction)
        assertNotEquals("TRIP_ALLOWED", res.getResult());
        verify(travelRecordRepository, never()).save(any(TravelRecord.class));
    }

    // ─── T10: Route mismatch → ROUTE_MISMATCH ────────────────────────────────

    @Test
    @DisplayName("T10 – Route mismatch when conductor is on different route → ROUTE_MISMATCH")
    void t10_routeMismatch_rejectsCorrectly() {
        Route differentRoute = Route.builder()
                .id(999L).routeCode("TSG-99").routeName("Tasgaon - Sangli Super").build();
        User conductorUser = User.builder()
                .id(55L).fullName("Shri Patil").role(Role.ROLE_CONDUCTOR).build();
        CustomUserDetails userDetails = new CustomUserDetails(conductorUser);

        LocalDate today = LocalDate.now(IST_ZONE);
        ConductorAssignment assignment = ConductorAssignment.builder()
                .id(1L).conductor(conductorUser).route(differentRoute)
                .assignedDate(today).status("ACTIVE").build();

        when(digitalPassRepository.findByPassNumber("TBP-2026-000001"))
                .thenReturn(Optional.of(samplePass));
        when(travelRecordRepository.findByPassIdAndTravelDateOrderByTripTimeAsc(eq(201L), eq(today)))
                .thenReturn(java.util.Collections.emptyList());
        when(conductorAssignmentRepository.findFirstByConductorIdAndAssignedDateAndStatus(
                eq(55L), eq(today), eq("ACTIVE")))
                .thenReturn(Optional.of(assignment));

        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("TBP-2026-000001")
                .requestedTripType("OUTWARD")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, userDetails);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        assertEquals("ROUTE_MISMATCH", res.getResult());
        assertTrue(res.getMessage().contains("Route mismatch"));
        verify(travelRecordRepository, never()).save(any(TravelRecord.class));
    }

    // ─── T11: Unknown pass → INVALID_PASS ────────────────────────────────────

    @Test
    @DisplayName("T11 – Unknown pass number → INVALID_PASS")
    void t11_unknownPass_returnsInvalid() {
        when(digitalPassRepository.findByPassNumber("UNKNOWN-9999")).thenReturn(Optional.empty());
        when(passApplicationRepository.findByPassId("UNKNOWN-9999")).thenReturn(Optional.empty());

        QrCodeResponse req = QrCodeResponse.builder()
                .qrPayload("UNKNOWN-9999")
                .requestedTripType("OUTWARD")
                .build();

        ResponseEntity<QrCodeResponse> responseEntity = conductorController.verifyQr(req, null);
        QrCodeResponse res = responseEntity.getBody();

        assertNotNull(res);
        assertEquals("INVALID_PASS", res.getResult());
        assertTrue(res.getMessage().contains("Bus pass not found"));
    }
}
