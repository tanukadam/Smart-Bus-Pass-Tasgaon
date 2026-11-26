package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.dto.QrCodeResponse;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.DigitalPassRepository;
import com.tasgaon.smartbuspass.repository.PassApplicationRepository;
import com.tasgaon.smartbuspass.repository.TravelRecordRepository;
import com.tasgaon.smartbuspass.security.CustomUserDetails;
import com.tasgaon.smartbuspass.service.DigitalPassService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Conductor QR Pass Verification Terminal.
 *
 * Key Design Rules (Tasgaon MSRTC Monthly Pass):
 * - Each pass allows exactly ONE OUTWARD trip and ONE RETURN trip per IST calendar day.
 * - The conductor explicitly selects "OUTWARD" or "RETURN" before scanning.
 * - The backend records each direction as a SEPARATE TravelRecord row.
 * - The QR code is NEVER permanently invalidated after a single scan.
 * - Accidental rapid re-scans of the same direction (within 15 seconds) are detected and
 *   reported without double-recording a new TravelRecord row.
 * - Scanning the same direction again after the 15-second window is rejected with
 *   DIRECTION_ALREADY_SCANNED, explaining that this direction was already verified today.
 * - Only when BOTH outward and return are done is the pass fully exhausted for the day.
 */
@RestController
@RequestMapping("/api/v1/conductor")
@RequiredArgsConstructor
public class ConductorController {

    private final DigitalPassService digitalPassService;
    private final DigitalPassRepository digitalPassRepository;
    private final PassApplicationRepository passApplicationRepository;
    private final TravelRecordRepository travelRecordRepository;
    private final com.tasgaon.smartbuspass.repository.ConductorAssignmentRepository conductorAssignmentRepository;
    private final com.tasgaon.smartbuspass.service.TrackingService trackingService;

    /** Indian Standard Time – all dates/times enforced in IST. */
    private static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");

    /** Display formatter for scan timestamps (12-hour IST). */
    private static final DateTimeFormatter TIME_FORMATTER =
            DateTimeFormatter.ofPattern("hh:mm:ss a");

    /** Cooldown window (seconds) to detect accidental duplicate scans of the same direction. */
    private static final long DUPLICATE_SCAN_COOLDOWN_SECONDS = 15;

    // ─────────────────────────────────────────────────────────────────────────
    // QR Image URL lookup (optional, for pass preview)
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/qr/{passId}")
    public ResponseEntity<QrCodeResponse> getQrCode(@PathVariable String passId) {
        DigitalPass dp = digitalPassService.findByPassId(passId)
                .orElseThrow(() -> new IllegalArgumentException("Pass not found: " + passId));
        return ResponseEntity.ok(new QrCodeResponse(dp.getQrImageUrl()));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Core QR Verification – direction-aware, multi-use pass
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Verify a passenger's QR bus pass.
     *
     * Request body fields consumed:
     *   qrPayload         – scanned QR text or manual pass ID
     *   requestedTripType – "OUTWARD" or "RETURN" (selected by conductor; defaults to auto-detect)
     *
     * Response:
     *   result   – TRIP_ALLOWED | DUPLICATE_SCAN | DIRECTION_ALREADY_SCANNED |
     *              ALREADY_USED_TODAY | EXPIRED | INVALID_PASS |
     *              PAYMENT_APPROVAL_ISSUE | ROUTE_MISMATCH
     *   message  – human-readable explanation
     *   + rich passenger/route/trip metadata
     */
    @PostMapping("/verify")
    public ResponseEntity<QrCodeResponse> verifyQr(
            @RequestBody QrCodeResponse request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {

        // 1. Extract raw payload
        String payload = (request.getQrPayload() != null && !request.getQrPayload().isBlank())
                ? request.getQrPayload()
                : request.getQrData();

        if (payload == null || payload.trim().isEmpty()) {
            return ResponseEntity.ok(QrCodeResponse.builder()
                    .result(VerificationResult.INVALID_PASS.name())
                    .message("No QR payload or Pass ID provided.")
                    .build());
        }

        String passNumber = extractPassNumber(payload.trim());

        // 2. Locate digital pass (by pass number, or fall back via application)
        Optional<DigitalPass> opt = digitalPassRepository.findByPassNumber(passNumber);
        if (opt.isEmpty()) {
            Optional<PassApplication> appOpt = passApplicationRepository.findByPassId(passNumber);
            if (appOpt.isPresent()) {
                opt = digitalPassRepository.findByApplicationId(appOpt.get().getId());
            }
        }

        if (opt.isEmpty()) {
            return ResponseEntity.ok(QrCodeResponse.builder()
                    .result(VerificationResult.INVALID_PASS.name())
                    .message("Bus pass not found for identifier: " + passNumber)
                    .passNumber(passNumber)
                    .build());
        }

        DigitalPass dp = opt.get();
        PassApplication app = dp.getApplication();
        User passenger = dp.getPassenger();
        PassType pt = (app != null) ? app.getPassType() : null;

        LocalDate todayIst = LocalDate.now(IST_ZONE);
        LocalDateTime nowIst = LocalDateTime.now(IST_ZONE);

        // 3. Build base response with pass metadata
        long daysDiff = ChronoUnit.DAYS.between(todayIst, dp.getExpiryDate());
        int remainingDays = (int) Math.max(0, daysDiff);
        String remainingDaysText;
        if (todayIst.isAfter(dp.getExpiryDate())) {
            remainingDaysText = "Expired";
        } else if (remainingDays == 0) {
            remainingDaysText = "Expires today";
        } else if (remainingDays == 1) {
            remainingDaysText = "1 day remaining";
        } else {
            remainingDaysText = remainingDays + " days remaining";
        }

        QrCodeResponse response = QrCodeResponse.builder()
                .passNumber(dp.getPassNumber())
                .passengerName(passenger != null ? passenger.getFullName() : "N/A")
                .passCategory(pt != null && pt.getCategory() != null ? pt.getCategory().name() : "N/A")
                .passType(pt != null && pt.getDuration() != null ? pt.getDuration().name() : "N/A")
                .routeName(dp.getRoute() != null ? dp.getRoute().getRouteName() : "N/A")
                .routeCode(dp.getRoute() != null ? dp.getRoute().getRouteCode() : "N/A")
                .sourceStop(dp.getSourceStop() != null ? dp.getSourceStop().getStopName() : "N/A")
                .destinationStop(dp.getDestinationStop() != null ? dp.getDestinationStop().getStopName() : "N/A")
                .startDate(dp.getStartDate() != null ? dp.getStartDate().toString() : "N/A")
                .expiryDate(dp.getExpiryDate() != null ? dp.getExpiryDate().toString() : "N/A")
                .remainingDays(remainingDays)
                .remainingDaysText(remainingDaysText)
                .passStatus(dp.getStatus() != null ? dp.getStatus().name() : "UNKNOWN")
                .paymentStatus(app != null && app.getPaymentStatus() != null
                        ? app.getPaymentStatus().name() : "UNKNOWN")
                .build();

        // 4. Pass expiry check
        if (todayIst.isAfter(dp.getExpiryDate())) {
            response.setResult(VerificationResult.EXPIRED.name());
            response.setMessage("Pass expired on " + dp.getExpiryDate() + ". Renewal required.");
            return ResponseEntity.ok(response);
        }

        // 5. Pass status active check
        if (dp.getStatus() != PassStatus.ACTIVE) {
            response.setResult(VerificationResult.INVALID_PASS.name());
            response.setMessage("Pass is inactive or cancelled (Status: " + dp.getStatus() + ").");
            return ResponseEntity.ok(response);
        }

        // 6. Payment & approval check
        if (app != null) {
            if (app.getStatus() == ApplicationStatus.REJECTED) {
                response.setResult(VerificationResult.PAYMENT_APPROVAL_ISSUE.name());
                response.setMessage("Pass application was rejected by transit admin.");
                return ResponseEntity.ok(response);
            }
            if (app.getPaymentStatus() != null && app.getPaymentStatus() != PaymentStatus.SUCCESS) {
                response.setResult(VerificationResult.PAYMENT_APPROVAL_ISSUE.name());
                response.setMessage("Pass payment status is " + app.getPaymentStatus() + ".");
                return ResponseEntity.ok(response);
            }
        }

        // 7. Pass start date check
        if (todayIst.isBefore(dp.getStartDate())) {
            response.setResult(VerificationResult.INVALID_PASS.name());
            response.setMessage("Pass validity starts on " + dp.getStartDate() + ".");
            return ResponseEntity.ok(response);
        }

        // 8. Fetch today's travel records for this pass
        List<TravelRecord> todayTrips =
                travelRecordRepository.findByPassIdAndTravelDateOrderByTripTimeAsc(dp.getId(), todayIst);

        // Resolve OUTWARD and RETURN trips already recorded today
        TravelRecord outwardRecord = todayTrips.stream()
                .filter(t -> t.getTripType() == TripType.OUTWARD ||
                        (t.getTripNumber() != null && t.getTripNumber() == 1))
                .findFirst()
                .orElse(null);

        TravelRecord returnRecord = todayTrips.stream()
                .filter(t -> t.getTripType() == TripType.RETURN ||
                        (t.getTripNumber() != null && t.getTripNumber() == 2))
                .findFirst()
                .orElse(null);

        String outwardTimeStr = (outwardRecord != null && outwardRecord.getTripTime() != null)
                ? outwardRecord.getTripTime().format(TIME_FORMATTER) : null;
        String returnTimeStr = (returnRecord != null && returnRecord.getTripTime() != null)
                ? returnRecord.getTripTime().format(TIME_FORMATTER) : null;

        response.setOutwardTripTime(outwardTimeStr);
        response.setReturnTripTime(returnTimeStr);
        response.setOutwardCommuteTime(outwardTimeStr);
        response.setReturnCommuteTime(returnTimeStr);

        // 9. Determine which direction the conductor selected
        // If the conductor explicitly sent a direction, honour it. Otherwise auto-detect.
        TripType requestedDirection = null;
        String rawDirection = request.getRequestedTripType();
        if (rawDirection != null && !rawDirection.isBlank()) {
            try {
                requestedDirection = TripType.valueOf(rawDirection.trim().toUpperCase());
            } catch (IllegalArgumentException ignored) {
                // Fall through to auto-detect if unknown string provided
            }
        }

        // Auto-detect: if no direction was given, use first available (OUTWARD → RETURN order)
        if (requestedDirection == null) {
            requestedDirection = (outwardRecord == null) ? TripType.OUTWARD : TripType.RETURN;
        }

        // 10. Check if the specifically requested direction is already recorded today
        TravelRecord existingDirectionRecord =
                (requestedDirection == TripType.OUTWARD) ? outwardRecord : returnRecord;

        if (existingDirectionRecord != null) {
            // Accidental rapid duplicate scan of the SAME direction within cooldown window
            long secondsSinceLast = Math.abs(
                    ChronoUnit.SECONDS.between(existingDirectionRecord.getTripTime(), nowIst));
            if (secondsSinceLast < DUPLICATE_SCAN_COOLDOWN_SECONDS) {
                String recordedAt = existingDirectionRecord.getTripTime().format(TIME_FORMATTER);
                response.setResult(VerificationResult.DUPLICATE_SCAN.name());
                response.setMessage("Accidental duplicate scan prevented: " +
                        requestedDirection.name() + " trip was already verified " +
                        secondsSinceLast + "s ago at " + recordedAt + ". No new record created.");
                response.setTripDate(todayIst.toString());
                response.setTripTime(recordedAt);
                response.setTripType(requestedDirection.name());
                response.setTripNumber(requestedDirection == TripType.OUTWARD ? 1 : 2);
                response.setTripsUsedToday(todayTrips.size());
                response.setRemainingTripsToday(Math.max(0, 2 - todayTrips.size()));
                return ResponseEntity.ok(response);
            }

            // Same direction attempted again after the cooldown window: reject clearly
            String recordedAt = existingDirectionRecord.getTripTime().format(TIME_FORMATTER);
            String otherDir = (requestedDirection == TripType.OUTWARD) ? "RETURN" : "OUTWARD";
            boolean otherDirAvailable = (requestedDirection == TripType.OUTWARD)
                    ? (returnRecord == null) : (outwardRecord == null);

            response.setResult(VerificationResult.DIRECTION_ALREADY_SCANNED.name());
            response.setMessage(requestedDirection.name() + " trip was already verified today at " +
                    recordedAt + ". " +
                    (otherDirAvailable
                            ? "The " + otherDir + " journey scan is still available."
                            : "Both OUTWARD and RETURN trips have been used for today."));
            response.setTripDate(todayIst.toString());
            response.setPreviousTripTime(recordedAt);
            response.setTripType(requestedDirection.name());
            response.setTripsUsedToday(todayTrips.size());
            response.setRemainingTripsToday(Math.max(0, 2 - todayTrips.size()));
            return ResponseEntity.ok(response);
        }

        // 11. Both directions already done → daily limit reached
        if (outwardRecord != null && returnRecord != null) {
            response.setResult(VerificationResult.ALREADY_USED_TODAY.name());
            response.setMessage("Daily travel limit reached (2/2 trips used). Outward at " +
                    outwardTimeStr + " and Return at " + returnTimeStr + " are both completed today.");
            response.setPreviousTripTime("Outward: " + outwardTimeStr + ", Return: " + returnTimeStr);
            response.setTripDate(todayIst.toString());
            response.setTripsUsedToday(2);
            response.setRemainingTripsToday(0);
            return ResponseEntity.ok(response);
        }

        // 12. Active duty bus & route lookup
        Bus activeBus = null;
        Route activeRoute = null;
        if (userDetails != null && userDetails.getUser() != null) {
            Optional<ConductorAssignment> ca = conductorAssignmentRepository
                    .findFirstByConductorIdAndAssignedDateAndStatus(
                            userDetails.getUser().getId(), todayIst, "ACTIVE");
            if (ca.isEmpty()) {
                ca = conductorAssignmentRepository
                        .findFirstByConductorIdAndStatusOrderByAssignedDateDesc(
                                userDetails.getUser().getId(), "ACTIVE");
            }
            if (ca.isPresent()) {
                activeBus = ca.get().getBus();
                activeRoute = ca.get().getRoute();
                if (activeRoute == null && activeBus != null) {
                    activeRoute = activeBus.getCurrentRoute();
                }
            }
        }

        // 13. Route mismatch check
        if (activeRoute != null && dp.getRoute() != null &&
                !dp.getRoute().getId().equals(activeRoute.getId())) {
            response.setResult(VerificationResult.ROUTE_MISMATCH.name());
            response.setMessage("Route mismatch: Pass is for " + dp.getRoute().getRouteName() +
                    " (" + dp.getRoute().getRouteCode() + "), but duty is on " +
                    activeRoute.getRouteName() + " (" + activeRoute.getRouteCode() + ").");
            return ResponseEntity.ok(response);
        }

        // 14. Record the new trip in the requested direction
        int tripNumber = (requestedDirection == TripType.OUTWARD) ? 1 : 2;
        String scanMessage = (requestedDirection == TripType.OUTWARD)
                ? "Trip 1 Allowed: Outward Commute. Pass verified successfully (Return trip still available today)."
                : "Trip 2 Allowed: Return Commute. Pass verified successfully (Outward was at " + outwardTimeStr + ").";

        User conductorUser = (userDetails != null) ? userDetails.getUser() : null;
        TravelRecord travelRecord = TravelRecord.builder()
                .pass(dp)
                .conductor(conductorUser)
                .bus(activeBus)
                .route(dp.getRoute())
                .travelDate(todayIst)
                .tripTime(nowIst)
                .tripType(requestedDirection)
                .tripNumber(tripNumber)
                .scanStatus(VerificationResult.TRIP_ALLOWED)
                .remarks(requestedDirection.name().charAt(0) +
                        requestedDirection.name().substring(1).toLowerCase() +
                        " commute scanned on " + todayIst + " at " + nowIst.format(TIME_FORMATTER))
                .build();
        travelRecordRepository.save(travelRecord);

        String tripTimeStr = nowIst.format(TIME_FORMATTER);
        if (requestedDirection == TripType.OUTWARD) {
            response.setOutwardTripTime(tripTimeStr);
            response.setOutwardCommuteTime(tripTimeStr);
        } else {
            response.setReturnTripTime(tripTimeStr);
            response.setReturnCommuteTime(tripTimeStr);
        }

        int tripsUsedNow = todayTrips.size() + 1;
        response.setResult(VerificationResult.TRIP_ALLOWED.name());
        response.setMessage(scanMessage);
        response.setTripDate(todayIst.toString());
        response.setTripTime(tripTimeStr);
        response.setTripType(requestedDirection.name());
        response.setTripNumber(tripNumber);
        response.setTripsUsedToday(tripsUsedNow);
        response.setRemainingTripsToday(2 - tripsUsedNow);
        return ResponseEntity.ok(response);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Scan History
    // ─────────────────────────────────────────────────────────────────────────

    /** Conductor's full scan history (TravelRecord), most recent first. */
    @GetMapping("/history")
    public ResponseEntity<List<TravelRecord>> getHistory(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails != null && userDetails.getUser() != null) {
            return ResponseEntity.ok(
                    travelRecordRepository.findByConductorIdOrderByTripTimeDesc(
                            userDetails.getUser().getId()));
        }
        return ResponseEntity.ok(List.of());
    }

    /** Alias for /history – used by ShiftHistoryPage and ConductorDashboard. */
    @GetMapping("/verifications")
    public ResponseEntity<List<TravelRecord>> getVerifications(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails != null && userDetails.getUser() != null) {
            return ResponseEntity.ok(
                    travelRecordRepository.findByConductorIdOrderByTripTimeDesc(
                            userDetails.getUser().getId()));
        }
        return ResponseEntity.ok(List.of());
    }

    /** Alias for /history – legacy endpoint kept for compatibility. */
    @GetMapping("/scans")
    public ResponseEntity<List<TravelRecord>> getAllScans(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails != null && userDetails.getUser() != null) {
            return ResponseEntity.ok(
                    travelRecordRepository.findByConductorIdOrderByTripTimeDesc(
                            userDetails.getUser().getId()));
        }
        return ResponseEntity.ok(List.of());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Today's Duty
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/duty")
    public ResponseEntity<?> getTodayDuty(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getUser() == null) {
            return ResponseEntity.ok(Map.of("message", "No duty assigned for today yet."));
        }
        LocalDate today = LocalDate.now(IST_ZONE);
        Optional<ConductorAssignment> assignment = conductorAssignmentRepository
                .findFirstByConductorIdAndAssignedDateAndStatus(
                        userDetails.getUser().getId(), today, "ACTIVE");
        if (assignment.isEmpty()) {
            assignment = conductorAssignmentRepository
                    .findFirstByConductorIdAndStatusOrderByAssignedDateDesc(
                            userDetails.getUser().getId(), "ACTIVE");
        }
        return assignment.<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(Map.of("message", "No duty assigned for today yet.")));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Statistics (enhanced with outward/return breakdown)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Today's scan statistics for the authenticated conductor.
     * Returns: totalScansToday, validPassesVerified, invalidPasses,
     *          expiredPasses, outwardScans, returnScans.
     */
    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getStats(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        LocalDate today = LocalDate.now(IST_ZONE);

        long totalScans;
        long validScans;
        long outwardScans;
        long returnScans;

        if (userDetails != null && userDetails.getUser() != null) {
            Long conductorId = userDetails.getUser().getId();
            totalScans = travelRecordRepository.countByConductorIdAndTravelDate(conductorId, today);
            validScans = travelRecordRepository.countByConductorIdAndTravelDateAndScanStatus(
                    conductorId, today, VerificationResult.TRIP_ALLOWED);
            outwardScans = travelRecordRepository.countByConductorIdAndTravelDateAndTripType(
                    conductorId, today, TripType.OUTWARD);
            returnScans = travelRecordRepository.countByConductorIdAndTravelDateAndTripType(
                    conductorId, today, TripType.RETURN);
        } else {
            totalScans = travelRecordRepository.countByTravelDate(today);
            validScans = totalScans;
            outwardScans = 0;
            returnScans = 0;
        }

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalScansToday", totalScans);
        stats.put("validPassesVerified", validScans);
        stats.put("invalidPasses", Math.max(0, totalScans - validScans));
        stats.put("outwardScans", outwardScans);
        stats.put("returnScans", returnScans);
        return ResponseEntity.ok(stats);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GPS Location Update & Duty Lifecycle Controls
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping("/location")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.BusLocationDTO> updateLocation(
            @RequestBody com.tasgaon.smartbuspass.dto.LocationUpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(trackingService.updateBusLocation(
                request, userDetails != null ? userDetails.getUser() : null));
    }

    @PostMapping("/duty/start")
    public ResponseEntity<?> startDuty(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getUser() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Conductor authentication required"));
        }
        LocalDate today = LocalDate.now(IST_ZONE);
        Optional<ConductorAssignment> assignment = conductorAssignmentRepository
                .findFirstByConductorIdAndAssignedDateAndStatus(
                        userDetails.getUser().getId(), today, "ACTIVE");
        if (assignment.isEmpty()) {
            assignment = conductorAssignmentRepository
                    .findFirstByConductorIdAndStatusOrderByAssignedDateDesc(
                            userDetails.getUser().getId(), "ACTIVE");
        }
        if (assignment.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "No active duty assigned for your account today."));
        }
        ConductorAssignment ca = assignment.get();
        ca.setStatus("ACTIVE");
        conductorAssignmentRepository.save(ca);
        return ResponseEntity.ok(Map.of(
                "message", "Duty started successfully. GPS telemetry active.",
                "dutyId", ca.getId(),
                "busId", ca.getBus().getId(),
                "busNumber", ca.getBus().getBusNumber(),
                "routeCode", ca.getRoute().getRouteCode()
        ));
    }

    @PostMapping("/duty/end")
    public ResponseEntity<?> endDuty(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getUser() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Conductor authentication required"));
        }
        LocalDate today = LocalDate.now(IST_ZONE);
        Optional<ConductorAssignment> assignment = conductorAssignmentRepository
                .findFirstByConductorIdAndAssignedDateAndStatus(
                        userDetails.getUser().getId(), today, "ACTIVE");
        if (assignment.isEmpty()) {
            assignment = conductorAssignmentRepository
                    .findFirstByConductorIdAndStatusOrderByAssignedDateDesc(
                            userDetails.getUser().getId(), "ACTIVE");
        }
        if (assignment.isPresent()) {
            ConductorAssignment ca = assignment.get();
            ca.setStatus("COMPLETED");
            conductorAssignmentRepository.save(ca);
            trackingService.endBusDuty(ca.getBus().getId(), userDetails.getUser());
            return ResponseEntity.ok(Map.of(
                    "message", "Duty completed successfully. GPS telemetry stopped.",
                    "busNumber", ca.getBus().getBusNumber()
            ));
        }
        return ResponseEntity.ok(Map.of("message", "No active duty to end."));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Extracts the pass number from a full QR payload or plain pass ID string.
     * QR format: TSG#<passNumber>#UID<id>#RT<routeId>#...
     */
    private String extractPassNumber(String payload) {
        if (payload == null) return "";
        if (payload.contains("#")) {
            String[] parts = payload.split("#");
            if (parts.length > 1 && !parts[1].isBlank()) {
                return parts[1].trim();
            }
        }
        return payload.trim();
    }
}
