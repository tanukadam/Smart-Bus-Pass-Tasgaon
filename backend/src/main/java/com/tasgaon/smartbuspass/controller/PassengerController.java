package com.tasgaon.smartbuspass.controller;

import com.tasgaon.smartbuspass.dto.PassApplicationRequest;
import com.tasgaon.smartbuspass.dto.PaymentRequest;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.DigitalPassRepository;
import com.tasgaon.smartbuspass.security.CustomUserDetails;
import com.tasgaon.smartbuspass.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/passenger")
@RequiredArgsConstructor
public class PassengerController {

    private final PassApplicationService applicationService;
    private final PaymentService paymentService;
    private final DigitalPassRepository digitalPassRepository;
    private final ComplaintService complaintService;
    private final NotificationService notificationService;
    private final com.tasgaon.smartbuspass.repository.TravelRecordRepository travelRecordRepository;
    private final com.tasgaon.smartbuspass.repository.PassTypeRepository passTypeRepository;
    private final com.tasgaon.smartbuspass.repository.PassApplicationRepository passApplicationRepository;

    @GetMapping("/applications")
    public ResponseEntity<List<PassApplication>> getMyApplications(@AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(applicationService.getApplicationsForPassenger(userDetails.getUser().getId()));
    }

    @GetMapping("/applications/{id}")
    public ResponseEntity<PassApplication> getApplicationById(@PathVariable String id) {
        return ResponseEntity.ok(applicationService.findApplicationByIdOrPassId(id));
    }

    @GetMapping("/fare-estimate")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.FareBreakdown> getFareEstimate(
            @RequestParam Long passTypeId,
            @RequestParam Long routeId,
            @RequestParam Long sourceStopId,
            @RequestParam Long destinationStopId) {
        return ResponseEntity.ok(applicationService.getFareEstimate(passTypeId, routeId, sourceStopId, destinationStopId));
    }

    @PostMapping(value = "/applications", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PassApplication> submitApplication(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam("passTypeId") Long passTypeId,
            @RequestParam("sourceStopId") Long sourceStopId,
            @RequestParam("destinationStopId") Long destinationStopId,
            @RequestParam("routeId") Long routeId,
            @RequestParam(value = "institutionName", required = false) String institutionName,
            @RequestParam(value = "studentIdNumber", required = false) String studentIdNumber,
            @RequestParam(value = "organizationName", required = false) String organizationName,
            @RequestParam(value = "employeeIdNumber", required = false) String employeeIdNumber,
            @RequestParam(value = "disabilityIdNumber", required = false) String disabilityIdNumber,
            @RequestParam(value = "dateOfBirth", required = false) String dateOfBirthStr,
            // Verification document uploads
            @RequestParam(value = "aadharFile", required = false) MultipartFile aadharFile,
            @RequestParam(value = "idFile", required = false) MultipartFile idFile,
            @RequestParam(value = "photoFile", required = false) MultipartFile photoFile,
            @RequestParam(value = "studentIdFile", required = false) MultipartFile studentIdFile,
            @RequestParam(value = "bonafideFile", required = false) MultipartFile bonafideFile,
            @RequestParam(value = "govtPhotoIdFile", required = false) MultipartFile govtPhotoIdFile,
            @RequestParam(value = "disabilityCertificateFile", required = false) MultipartFile disabilityCertificateFile,
            @RequestParam(value = "employeeIdFile", required = false) MultipartFile employeeIdFile,
            @RequestParam(value = "hrLetterFile", required = false) MultipartFile hrLetterFile) throws IOException {

        LocalDate dateOfBirth = null;
        if (dateOfBirthStr != null && !dateOfBirthStr.trim().isEmpty()) {
            try {
                dateOfBirth = LocalDate.parse(dateOfBirthStr.trim());
            } catch (Exception e) {
                throw new IllegalArgumentException("Invalid dateOfBirth format. Please provide YYYY-MM-DD.");
            }
        }

        PassApplicationRequest request = PassApplicationRequest.builder()
                .passTypeId(passTypeId)
                .sourceStopId(sourceStopId)
                .destinationStopId(destinationStopId)
                .routeId(routeId)
                .institutionName(institutionName)
                .studentIdNumber(studentIdNumber)
                .organizationName(organizationName)
                .employeeIdNumber(employeeIdNumber)
                .disabilityIdNumber(disabilityIdNumber)
                .dateOfBirth(dateOfBirth)
                .build();

        PassApplication app = applicationService.submitApplication(
                userDetails.getUser().getId(), request,
                aadharFile, idFile, photoFile,
                studentIdFile, bonafideFile,
                govtPhotoIdFile, disabilityCertificateFile,
                employeeIdFile, hrLetterFile);

        return new ResponseEntity<>(app, HttpStatus.CREATED);
    }

    @GetMapping("/payments/config")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.PaymentConfigResponse> getPaymentConfig() {
        return ResponseEntity.ok(paymentService.getPaymentConfig());
    }

    @PostMapping("/payments/initiate")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.PaymentInitiateResponse> initiatePayment(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody com.tasgaon.smartbuspass.dto.PaymentInitiateRequest request) {
        return ResponseEntity.ok(paymentService.initiatePayment(userDetails.getUser().getId(), request));
    }

    @PostMapping("/payments/demo/confirm")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.PaymentReceiptResponse> confirmDemoPayment(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody com.tasgaon.smartbuspass.dto.DemoPaymentConfirmRequest request) throws IOException {
        return ResponseEntity.ok(paymentService.confirmDemoPayment(userDetails.getUser().getId(), request));
    }

    @PostMapping("/payments/razorpay/verify")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.PaymentReceiptResponse> verifyRazorpayPayment(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody com.tasgaon.smartbuspass.dto.RazorpayVerifyRequest request) throws IOException {
        return ResponseEntity.ok(paymentService.verifyRazorpayPayment(userDetails.getUser().getId(), request));
    }

    @PostMapping("/payments/cancel")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.PaymentReceiptResponse> cancelPayment(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam Long paymentId,
            @RequestParam(required = false) String reason) {
        return ResponseEntity.ok(paymentService.cancelPayment(userDetails.getUser().getId(), paymentId, reason));
    }

    @GetMapping("/payments/history")
    public ResponseEntity<List<com.tasgaon.smartbuspass.dto.PaymentReceiptResponse>> getPaymentHistory(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(paymentService.getPaymentHistory(userDetails.getUser().getId()));
    }

    @GetMapping("/payments/{id}/receipt")
    public ResponseEntity<com.tasgaon.smartbuspass.dto.PaymentReceiptResponse> getPaymentReceipt(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable Long id) {
        return ResponseEntity.ok(paymentService.getReceipt(userDetails.getUser().getId(), id));
    }

    @PostMapping("/payments/confirm")
    public ResponseEntity<DigitalPass> confirmPayment(
            @Valid @RequestBody PaymentRequest request) throws IOException {
        DigitalPass pass = paymentService.processPaymentAndIssuePass(request);
        return ResponseEntity.ok(pass);
    }

    @GetMapping("/passes")
    public ResponseEntity<List<DigitalPass>> getMyPasses(@AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(digitalPassRepository.findByPassengerIdOrderByIssuedAtDesc(userDetails.getUser().getId()));
    }

    @GetMapping("/passes/active")
    public ResponseEntity<?> getActivePass(@AuthenticationPrincipal CustomUserDetails userDetails) {
        return digitalPassRepository.findFirstByPassengerIdAndStatus(userDetails.getUser().getId(), PassStatus.ACTIVE)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(Map.of("message", "No active pass found")));
    }

    @GetMapping("/travel-history")
    public ResponseEntity<List<TravelRecord>> getMyTravelHistory(@AuthenticationPrincipal CustomUserDetails userDetails) {
        Long passengerId = userDetails.getUser().getId();
        return ResponseEntity.ok(travelRecordRepository.findByPassPassengerIdOrderByTripTimeDesc(passengerId));
    }

    @GetMapping("/today-trips")
    public ResponseEntity<Map<String, Object>> getTodayTrips(@AuthenticationPrincipal CustomUserDetails userDetails) {
        Long passengerId = userDetails.getUser().getId();
        LocalDate todayIst = LocalDate.now(java.time.ZoneId.of("Asia/Kolkata"));
        java.util.Optional<DigitalPass> activePass = digitalPassRepository.findFirstByPassengerIdAndStatus(passengerId, PassStatus.ACTIVE);
        if (activePass.isEmpty()) {
            return ResponseEntity.ok(Map.of(
                    "hasActivePass", false,
                    "totalAllowedTripsToday", 2,
                    "tripsToday", 0,
                    "remainingTripsToday", 0,
                    "canTravelToday", false,
                    "outwardTripUsed", false,
                    "returnTripUsed", false,
                    "outwardCommuteUsed", false,
                    "returnCommuteUsed", false,
                    "message", "No active pass found"
            ));
        }
        DigitalPass dp = activePass.get();
        List<TravelRecord> todayTrips = travelRecordRepository.findByPassIdAndTravelDateOrderByTripTimeAsc(dp.getId(), todayIst);
        int tripsCount = todayTrips.size();
        int remaining = Math.max(0, 2 - tripsCount);
        boolean canTravel = tripsCount < 2;

        TravelRecord outwardTrip = todayTrips.stream()
                .filter(t -> t.getTripType() == com.tasgaon.smartbuspass.model.TripType.OUTWARD || (t.getTripNumber() != null && t.getTripNumber() == 1))
                .findFirst()
                .orElse(!todayTrips.isEmpty() ? todayTrips.get(0) : null);

        TravelRecord returnTrip = todayTrips.stream()
                .filter(t -> t.getTripType() == com.tasgaon.smartbuspass.model.TripType.RETURN || (t.getTripNumber() != null && t.getTripNumber() == 2))
                .findFirst()
                .orElse(todayTrips.size() > 1 ? todayTrips.get(1) : null);

        java.time.format.DateTimeFormatter timeFmt = java.time.format.DateTimeFormatter.ofPattern("hh:mm:ss a");
        String outwardTime = (outwardTrip != null && outwardTrip.getTripTime() != null)
                ? outwardTrip.getTripTime().format(timeFmt) : "";
        String returnTime = (returnTrip != null && returnTrip.getTripTime() != null)
                ? returnTrip.getTripTime().format(timeFmt) : "";

        String msg;
        if (tripsCount == 0) {
            msg = "2 commutes available today: Outward Commute & Return Commute";
        } else if (tripsCount == 1) {
            msg = "Outward commute completed at " + outwardTime + ". 1 Return commute available today!";
        } else {
            msg = "Both Outward & Return commutes completed today. Daily quota (2/2) completed.";
        }

        Map<String, Object> res = new HashMap<>();
        res.put("hasActivePass", true);
        res.put("passNumber", dp.getPassNumber());
        res.put("totalAllowedTripsToday", 2);
        res.put("tripsToday", tripsCount);
        res.put("remainingTripsToday", remaining);
        res.put("canTravelToday", canTravel);
        res.put("outwardTripUsed", outwardTrip != null);
        res.put("outwardTripTime", outwardTime);
        res.put("outwardCommuteTime", outwardTime);
        res.put("returnTripUsed", returnTrip != null);
        res.put("returnTripTime", returnTime);
        res.put("returnCommuteTime", returnTime);
        res.put("firstTripTime", outwardTime);
        res.put("message", msg);

        return ResponseEntity.ok(res);
    }

    @PostMapping("/renew")
    public ResponseEntity<?> renewPass(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody Map<String, Object> body) {
        Long passengerId = userDetails.getUser().getId();
        String passNumber = (String) body.get("passNumber");
        String durationStr = (String) body.get("duration");

        if (passNumber == null || passNumber.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Pass number is required for renewal"));
        }

        DigitalPass currentPass = digitalPassRepository.findByPassNumber(passNumber.trim())
                .orElseThrow(() -> new IllegalArgumentException("Pass not found: " + passNumber));

        if (!currentPass.getPassenger().getId().equals(passengerId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Unauthorized"));
        }

        PassDuration duration = (durationStr != null && durationStr.equalsIgnoreCase("THREE_MONTHS"))
                ? PassDuration.THREE_MONTHS
                : PassDuration.MONTHLY;

        PassApplication originalApp = currentPass.getApplication();
        PassCategory category = (originalApp != null && originalApp.getPassType() != null)
                ? originalApp.getPassType().getCategory()
                : PassCategory.STUDENT;

        PassType renewalPassType = passTypeRepository.findByCategoryAndDuration(category, duration)
                .orElseGet(() -> passTypeRepository.findByCategoryAndIsActiveTrue(category).stream()
                        .filter(pt -> pt.getDuration() == duration)
                        .findFirst()
                        .orElseThrow(() -> new IllegalArgumentException("Pass type not configured for " + category + " - " + duration)));

        LocalDate today = LocalDate.now(java.time.ZoneId.of("Asia/Kolkata"));
        LocalDate newStartDate = currentPass.getExpiryDate().isAfter(today) ? currentPass.getExpiryDate() : today;
        int validityDays = (duration == PassDuration.THREE_MONTHS) ? 90 : 30;
        LocalDate newExpiryDate = newStartDate.plusDays(validityDays);

        BigDecimal fare = applicationService.calculateFare(
                renewalPassType.getId(),
                currentPass.getRoute().getId(),
                currentPass.getSourceStop().getId(),
                currentPass.getDestinationStop().getId()
        );

        String renewalAppNumber = "RNW-TSG-" + java.time.Year.now().getValue() + "-" + String.format("%04d", new java.util.Random().nextInt(10000));

        PassApplication renewalApp = PassApplication.builder()
                .applicationNumber(renewalAppNumber)
                .passId(currentPass.getPassNumber())
                .passenger(currentPass.getPassenger())
                .passType(renewalPassType)
                .route(currentPass.getRoute())
                .sourceStop(currentPass.getSourceStop())
                .destinationStop(currentPass.getDestinationStop())
                .institutionName(originalApp != null ? originalApp.getInstitutionName() : null)
                .studentIdNumber(originalApp != null ? originalApp.getStudentIdNumber() : null)
                .organizationName(originalApp != null ? originalApp.getOrganizationName() : null)
                .employeeIdNumber(originalApp != null ? originalApp.getEmployeeIdNumber() : null)
                .disabilityIdNumber(originalApp != null ? originalApp.getDisabilityIdNumber() : null)
                .calculatedFare(fare)
                .status(ApplicationStatus.PENDING_PAYMENT)
                .paymentStatus(PaymentStatus.PENDING)
                .build();

        PassApplication savedRenewalApp = passApplicationRepository.save(renewalApp);

        Map<String, Object> renewalResponse = new java.util.HashMap<>();
        renewalResponse.put("applicationId", savedRenewalApp.getId());
        renewalResponse.put("applicationNumber", savedRenewalApp.getApplicationNumber());
        renewalResponse.put("passId", savedRenewalApp.getPassId());
        renewalResponse.put("category", category.name());
        renewalResponse.put("duration", duration.name());
        renewalResponse.put("currentExpiryDate", currentPass.getExpiryDate().toString());
        renewalResponse.put("newStartDate", newStartDate.toString());
        renewalResponse.put("newExpiryDate", newExpiryDate.toString());
        renewalResponse.put("validityDays", validityDays);
        renewalResponse.put("calculatedFare", fare);
        renewalResponse.put("status", savedRenewalApp.getStatus().name());
        return ResponseEntity.ok(renewalResponse);
    }

    @GetMapping("/complaints")
    public ResponseEntity<List<Complaint>> getMyComplaints(@AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(complaintService.getComplaintsByUser(userDetails.getUser().getId()));
    }

    @PostMapping("/complaints")
    public ResponseEntity<Complaint> submitComplaint(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody Map<String, String> body) {
        Complaint c = complaintService.submitComplaint(
                userDetails.getUser().getId(),
                body.getOrDefault("category", "GENERAL"),
                body.getOrDefault("subject", "Feedback"),
                body.getOrDefault("description", ""));
        return new ResponseEntity<>(c, HttpStatus.CREATED);
    }

    @GetMapping("/notifications")
    public ResponseEntity<List<Notification>> getNotifications(@AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(notificationService.getNotificationsForUser(userDetails.getUser().getId()));
    }

    @PutMapping("/notifications/{id}/read")
    public ResponseEntity<Void> markNotificationRead(@PathVariable Long id) {
        notificationService.markAsRead(id);
        return ResponseEntity.ok().build();
    }
}
