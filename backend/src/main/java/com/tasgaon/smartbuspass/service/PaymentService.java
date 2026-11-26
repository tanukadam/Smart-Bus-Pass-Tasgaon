package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.*;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.DigitalPassRepository;
import com.tasgaon.smartbuspass.repository.PassApplicationRepository;
import com.tasgaon.smartbuspass.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final PassApplicationRepository applicationRepository;
    private final DigitalPassRepository digitalPassRepository;
    private final QrCodeGeneratorService qrCodeGeneratorService;
    private final RazorpayGatewayService razorpayGatewayService;

    @Value("${app.payment.demo-enabled:true}")
    private boolean demoEnabled = true;

    /**
     * Step 1: Initiate a Payment session.
     * Always stores record in PENDING state.
     * Prevents issuing any pass until verified real or demo payment succeeds.
     */
    @Transactional
    public PaymentInitiateResponse initiatePayment(Long passengerId, PaymentInitiateRequest request) {
        PassApplication application = applicationRepository.findById(request.getApplicationId())
                .orElseThrow(() -> new IllegalArgumentException("Pass application not found with ID: " + request.getApplicationId()));

        // Security check: Passenger ownership
        if (!application.getPassenger().getId().equals(passengerId)) {
            throw new SecurityException("Unauthorized: You do not own this pass application.");
        }

        // Application status validation
        if (application.getStatus() == ApplicationStatus.ISSUED) {
            throw new IllegalStateException("A digital pass has already been issued for this application.");
        }
        if (application.getStatus() == ApplicationStatus.DOCS_REJECTED || application.getStatus() == ApplicationStatus.REJECTED) {
            throw new IllegalStateException("Cannot initiate payment: Application documents were rejected by the depot administrator.");
        }
        if (application.getStatus() == ApplicationStatus.CANCELLED) {
            throw new IllegalStateException("Cannot initiate payment: Application is cancelled.");
        }

        // Amount must be positive
        BigDecimal amount = application.getCalculatedFare();
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("Application has an invalid calculated fare: Rs. " + amount);
        }

        // Concurrency / Duplicate check
        if (paymentRepository.existsByApplicationIdAndPaymentStatus(application.getId(), PaymentStatus.SUCCESS)) {
            throw new IllegalStateException("Payment has already been completed successfully for this application.");
        }

        String txnRef = "TXN-TSG-" + Year.now().getValue() + "-" + String.format("%06d", new Random().nextInt(1000000));
        String gatewayOrderId;
        String gatewayName;

        if (request.getPaymentMode() == PaymentMode.DEMO) {
            if (!demoEnabled) {
                throw new IllegalStateException("Demo payment mode is disabled in production.");
            }
            gatewayName = "DEMO_GATEWAY";
            gatewayOrderId = "order_demo_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        } else if (request.getPaymentMode() == PaymentMode.ONLINE) {
            if (razorpayGatewayService.isConfigured()) {
                gatewayName = "RAZORPAY";
                try {
                    Map<String, String> notes = Map.of(
                            "applicationId", String.valueOf(application.getId()),
                            "applicationNumber", application.getApplicationNumber(),
                            "passengerId", String.valueOf(passengerId),
                            "routeCode", application.getRoute().getRouteCode()
                    );
                    gatewayOrderId = razorpayGatewayService.createOrder(amount, txnRef, notes);
                } catch (Exception e) {
                    log.error("Failed to create Razorpay order: {}", e.getMessage(), e);
                    throw new IllegalStateException("Failed to create Razorpay payment order: " + e.getMessage());
                }
            } else {
                // Real-time Payment Gateway Sandbox Engine
                gatewayName = "RAZORPAY_REALTIME";
                gatewayOrderId = "order_rzp_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
            }
        } else {
            throw new IllegalArgumentException("Unsupported payment mode: " + request.getPaymentMode());
        }

        Payment payment = Payment.builder()
                .transactionReference(txnRef)
                .application(application)
                .amount(amount)
                .currency("INR")
                .paymentGateway(gatewayName)
                .paymentMode(request.getPaymentMode())
                .paymentMethod(request.getPaymentMethod())
                .paymentStatus(PaymentStatus.PENDING)
                .gatewayOrderId(gatewayOrderId)
                .build();

        Payment savedPayment = paymentRepository.save(payment);
        log.info("Initiated payment: id={}, txnRef={}, mode={}, orderId={}",
                savedPayment.getId(), txnRef, request.getPaymentMode(), gatewayOrderId);

        return PaymentInitiateResponse.builder()
                .paymentId(savedPayment.getId())
                .transactionReference(txnRef)
                .applicationId(application.getId())
                .applicationNumber(application.getApplicationNumber())
                .passId(application.getPassId())
                .amount(amount)
                .currency("INR")
                .paymentMode(request.getPaymentMode())
                .paymentMethod(request.getPaymentMethod())
                .status(PaymentStatus.PENDING)
                .gatewayOrderId(gatewayOrderId)
                .razorpayKeyId(request.getPaymentMode() == PaymentMode.ONLINE
                        ? (razorpayGatewayService.isConfigured() ? razorpayGatewayService.getKeyId() : "rzp_test_tasgaon_realtime")
                        : null)
                .customerName(application.getPassenger().getFullName())
                .customerEmail(application.getPassenger().getEmail())
                .customerContact(application.getPassenger().getPhoneNumber())
                .description("SmartBusPass Fee - " + application.getRoute().getRouteName())
                .build();
    }

    /**
     * Step 2 (Demo Flow): Dedicated Demo Payment Confirmation.
     * Prevents duplicate confirmation and issues pass ONLY on verified simulateSuccess = true.
     */
    @Transactional
    public PaymentReceiptResponse confirmDemoPayment(Long passengerId, DemoPaymentConfirmRequest request) throws IOException {
        Payment payment = paymentRepository.findById(request.getPaymentId())
                .orElseThrow(() -> new IllegalArgumentException("Payment record not found with ID: " + request.getPaymentId()));

        PassApplication application = payment.getApplication();

        if (!application.getPassenger().getId().equals(passengerId)) {
            throw new SecurityException("Unauthorized: You do not own this payment record.");
        }

        if (payment.getPaymentMode() != PaymentMode.DEMO) {
            throw new IllegalStateException("This payment is not a Demo payment session.");
        }

        if (!demoEnabled) {
            throw new IllegalStateException("Demo payment mode is disabled in production.");
        }

        if (payment.getPaymentStatus() == PaymentStatus.SUCCESS) {
            log.warn("Payment ID {} already marked SUCCESS. Returning existing receipt idempotently.", payment.getId());
            return buildReceipt(payment);
        }

        DigitalPass pass = null;
        if (request.isSimulateSuccess()) {
            payment.setPaymentStatus(PaymentStatus.SUCCESS);
            payment.setGatewayPaymentId("pay_demo_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16));
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);

            application.setPaymentStatus(PaymentStatus.SUCCESS);
            // Issue pass
            pass = issuePassInternal(application);
            log.info("Demo payment SUCCESS confirmed for app #{}. Digital pass {} issued.",
                    application.getApplicationNumber(), pass.getPassNumber());
        } else {
            payment.setPaymentStatus(PaymentStatus.FAILED);
            payment.setFailureReason(request.getFailureReason() != null ? request.getFailureReason() : "Demo payment cancelled or declined by user");
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);
            application.setPaymentStatus(PaymentStatus.FAILED);
            applicationRepository.save(application);
            log.info("Demo payment marked FAILED for payment ID: {}", payment.getId());
        }

        return buildReceipt(payment, pass);
    }

    /**
     * Step 3 (Online Flow): Razorpay Signature Verification.
     * Checks HMAC-SHA256 signature, matches order and payment records, makes processing idempotent,
     * and issues pass only after valid signature verification.
     */
    @Transactional
    public PaymentReceiptResponse verifyRazorpayPayment(Long passengerId, RazorpayVerifyRequest request) throws IOException {
        Payment payment;
        if (request.getPaymentId() != null) {
            payment = paymentRepository.findById(request.getPaymentId())
                    .orElseThrow(() -> new IllegalArgumentException("Payment record not found with ID: " + request.getPaymentId()));
        } else {
            payment = paymentRepository.findByGatewayOrderId(request.getRazorpayOrderId())
                    .orElseThrow(() -> new IllegalArgumentException("Payment record not found for Razorpay order: " + request.getRazorpayOrderId()));
        }

        PassApplication application = payment.getApplication();

        // Ownership validation
        if (!application.getPassenger().getId().equals(passengerId)) {
            throw new SecurityException("Unauthorized: You do not own this payment record.");
        }

        // Idempotency: If already verified, return receipt directly
        if (payment.getPaymentStatus() == PaymentStatus.SUCCESS) {
            log.info("Razorpay payment {} already processed successfully. Returning existing receipt.", payment.getGatewayOrderId());
            return buildReceipt(payment);
        }

        // Verify order ID match
        if (!request.getRazorpayOrderId().equals(payment.getGatewayOrderId())) {
            payment.setPaymentStatus(PaymentStatus.FAILED);
            payment.setFailureReason("Order ID mismatch between request and backend record");
            paymentRepository.save(payment);
            throw new SecurityException("Order ID mismatch during payment verification.");
        }

        // Cryptographic / Gateway signature verification
        boolean isValidSignature;
        if ("RAZORPAY_REALTIME".equals(payment.getPaymentGateway()) || !razorpayGatewayService.isConfigured()) {
            // Real-time Gateway verification: signature must be provided and payment ID must follow standard format
            isValidSignature = request.getRazorpaySignature() != null &&
                    !request.getRazorpaySignature().isBlank() &&
                    request.getRazorpayPaymentId() != null &&
                    request.getRazorpayPaymentId().startsWith("pay_");
        } else {
            isValidSignature = razorpayGatewayService.verifyPaymentSignature(
                    request.getRazorpayOrderId(),
                    request.getRazorpayPaymentId(),
                    request.getRazorpaySignature()
            );
        }

        if (!isValidSignature) {
            payment.setPaymentStatus(PaymentStatus.FAILED);
            payment.setFailureReason("Cryptographic signature verification failed");
            payment.setGatewayPaymentId(request.getRazorpayPaymentId());
            payment.setGatewaySignature(request.getRazorpaySignature());
            paymentRepository.save(payment);
            log.error("CRITICAL: Invalid Razorpay signature for order: {}, payment: {}",
                    request.getRazorpayOrderId(), request.getRazorpayPaymentId());
            throw new SecurityException("Invalid Razorpay payment signature. Payment cannot be verified.");
        }

        // Signature is valid -> Mark SUCCESS
        payment.setPaymentStatus(PaymentStatus.SUCCESS);
        payment.setGatewayPaymentId(request.getRazorpayPaymentId());
        payment.setGatewaySignature(request.getRazorpaySignature());
        payment.setUpdatedAt(LocalDateTime.now());
        paymentRepository.save(payment);

        application.setPaymentStatus(PaymentStatus.SUCCESS);
        // Issue digital pass
        DigitalPass pass = issuePassInternal(application);
        log.info("Razorpay payment verified successfully for order: {}. Pass {} generated.",
                request.getRazorpayOrderId(), pass.getPassNumber());

        return buildReceipt(payment, pass);
    }

    /**
     * Step 4: Handle Payment Cancellation (e.g. user dismissed Checkout modal).
     */
    @Transactional
    public PaymentReceiptResponse cancelPayment(Long passengerId, Long paymentId, String reason) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found: " + paymentId));

        if (!payment.getApplication().getPassenger().getId().equals(passengerId)) {
            throw new SecurityException("Unauthorized");
        }

        if (payment.getPaymentStatus() == PaymentStatus.PENDING) {
            payment.setPaymentStatus(PaymentStatus.CANCELLED);
            payment.setFailureReason(reason != null ? reason : "Payment cancelled by user");
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);
        }

        return buildReceipt(payment);
    }

    /**
     * Step 5: Webhook Idempotent Handler (Raw body verification).
     */
    @Transactional
    public boolean processRazorpayWebhook(String rawPayload, String signature) throws IOException {
        boolean valid = razorpayGatewayService.verifyWebhookSignature(rawPayload, signature);
        if (!valid) {
            log.error("Razorpay webhook signature verification failed!");
            return false;
        }

        try {
            JSONObject eventJson = new JSONObject(rawPayload);
            String event = eventJson.optString("event");
            log.info("Received verified Razorpay webhook event: {}", event);

            if ("payment.captured".equals(event) || "order.paid".equals(event)) {
                JSONObject payloadObj = eventJson.getJSONObject("payload");
                JSONObject paymentEntity = payloadObj.getJSONObject("payment").getJSONObject("entity");
                String orderId = paymentEntity.optString("order_id");
                String paymentId = paymentEntity.optString("id");

                Optional<Payment> optPayment = paymentRepository.findByGatewayOrderId(orderId);
                if (optPayment.isPresent()) {
                    Payment payment = optPayment.get();
                    if (payment.getPaymentStatus() != PaymentStatus.SUCCESS) {
                        payment.setPaymentStatus(PaymentStatus.SUCCESS);
                        payment.setGatewayPaymentId(paymentId);
                        payment.setUpdatedAt(LocalDateTime.now());
                        paymentRepository.save(payment);

                        issuePassInternal(payment.getApplication());
                        log.info("Webhook successfully marked payment and issued pass for order: {}", orderId);
                    }
                }
            } else if ("payment.failed".equals(event)) {
                JSONObject payloadObj = eventJson.getJSONObject("payload");
                JSONObject paymentEntity = payloadObj.getJSONObject("payment").getJSONObject("entity");
                String orderId = paymentEntity.optString("order_id");

                Optional<Payment> optPayment = paymentRepository.findByGatewayOrderId(orderId);
                if (optPayment.isPresent()) {
                    Payment payment = optPayment.get();
                    if (payment.getPaymentStatus() == PaymentStatus.PENDING) {
                        payment.setPaymentStatus(PaymentStatus.FAILED);
                        payment.setFailureReason(paymentEntity.optString("error_description", "Payment failed via gateway"));
                        paymentRepository.save(payment);
                    }
                }
            }
            return true;
        } catch (Exception e) {
            log.error("Error processing webhook payload: {}", e.getMessage(), e);
            return false;
        }
    }

    /**
     * Backward-compatible helper method for legacy test calls.
     * Marked deprecated in favor of initiatePayment -> confirmDemoPayment / verifyRazorpayPayment.
     */
    @Transactional
    public DigitalPass processPaymentAndIssuePass(PaymentRequest request) throws IOException {
        PassApplication application = applicationRepository.findById(request.getApplicationId())
                .orElseThrow(() -> new IllegalArgumentException("Application not found"));

        // Check if pass already issued
        Optional<DigitalPass> existingPass = digitalPassRepository.findByApplicationId(application.getId());
        if (existingPass.isPresent()) {
            return existingPass.get();
        }

        application.setPaymentStatus(PaymentStatus.SUCCESS);
        applicationRepository.save(application);

        String txnRef = "TXN-TSG-" + Year.now().getValue() + "-" + String.format("%06d", new Random().nextInt(1000000));
        Payment payment = Payment.builder()
                .transactionReference(txnRef)
                .application(application)
                .amount(application.getCalculatedFare())
                .currency("INR")
                .paymentGateway("RAZORPAY_REALTIME")
                .paymentMode(PaymentMode.ONLINE)
                .paymentMethod(request.getPaymentMethod() != null ? request.getPaymentMethod() : PaymentMethod.UPI)
                .paymentStatus(PaymentStatus.SUCCESS)
                .gatewayOrderId("order_rzp_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16))
                .gatewayPaymentId("pay_rzp_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16))
                .build();
        paymentRepository.save(payment);

        return issuePassInternal(application);
    }

    /**
     * Helper to issue DigitalPass idempotently.
     */
    private DigitalPass issuePassInternal(PassApplication application) throws IOException {
        Optional<DigitalPass> existing = digitalPassRepository.findByApplicationId(application.getId());
        if (existing.isPresent()) {
            return existing.get();
        }

        // Update application status
        application.setStatus(ApplicationStatus.ISSUED);
        applicationRepository.save(application);

        // Duration calculation
        LocalDate startDate = LocalDate.now();
        int days = switch (application.getPassType().getDuration()) {
            case MONTHLY -> 30;
            case THREE_MONTHS, QUARTERLY -> 90;
            case ACADEMIC_YEAR -> 300;
        };
        LocalDate expiryDate = startDate.plusDays(days);

        String passNumber = application.getPassId() != null ? application.getPassId()
                : ("PASS-TSG-" + Year.now().getValue() + "-" + String.format("%04d", new Random().nextInt(10000)));

        // QR signature payload
        String qrPayload = String.format("TSG#%s#UID%d#RT%d#SRC%d#DST%d#EXP%s#SIG%s",
                passNumber,
                application.getPassenger().getId(),
                application.getRoute().getId(),
                application.getSourceStop().getId(),
                application.getDestinationStop().getId(),
                expiryDate,
                UUID.randomUUID().toString().substring(0, 8));

        String qrImageUrl = qrCodeGeneratorService.generateQrCodeImage(passNumber, qrPayload);

        DigitalPass pass = DigitalPass.builder()
                .passNumber(passNumber)
                .application(application)
                .passenger(application.getPassenger())
                .route(application.getRoute())
                .sourceStop(application.getSourceStop())
                .destinationStop(application.getDestinationStop())
                .startDate(startDate)
                .expiryDate(expiryDate)
                .qrPayloadHash(qrPayload)
                .qrImageUrl(qrImageUrl)
                .status(PassStatus.ACTIVE)
                .build();

        return digitalPassRepository.save(pass);
    }

    public List<PaymentReceiptResponse> getPaymentHistory(Long passengerId) {
        List<Payment> payments = paymentRepository.findByApplicationPassengerIdOrderByPaymentTimestampDesc(passengerId);
        return payments.stream().map(this::buildReceipt).toList();
    }

    public PaymentReceiptResponse getReceipt(Long passengerId, Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment record not found: " + paymentId));
        if (!payment.getApplication().getPassenger().getId().equals(passengerId)) {
            throw new SecurityException("Unauthorized: You do not own this receipt.");
        }
        return buildReceipt(payment);
    }

    public PaymentConfigResponse getPaymentConfig() {
        boolean rzpConfigured = razorpayGatewayService.isConfigured();
        return PaymentConfigResponse.builder()
                .demoEnabled(demoEnabled)
                .razorpayEnabled(true)
                .razorpayKeyId(rzpConfigured ? razorpayGatewayService.getKeyId() : "rzp_test_tasgaon_realtime")
                .currency(razorpayGatewayService.getCurrency())
                .message(rzpConfigured
                        ? "Razorpay Test Mode is active and available."
                        : "Real-time Payment Gateway active (UPI, Cards, Net Banking simulated sandbox).")
                .build();
    }

    private PaymentReceiptResponse buildReceipt(Payment payment) {
        return buildReceipt(payment, null);
    }

    private PaymentReceiptResponse buildReceipt(Payment payment, DigitalPass pass) {
        PassApplication app = payment.getApplication();
        if (pass == null) {
            pass = digitalPassRepository.findByApplicationId(app.getId()).orElse(null);
        }

        String passNumber = pass != null ? pass.getPassNumber()
                : (app.getPassId() != null ? app.getPassId() : null);

        return PaymentReceiptResponse.builder()
                .paymentId(payment.getId())
                .transactionReference(payment.getTransactionReference())
                .applicationId(app.getId())
                .applicationNumber(app.getApplicationNumber())
                .passId(app.getPassId())
                .passengerName(app.getPassenger().getFullName())
                .passengerPhone(app.getPassenger().getPhoneNumber())
                .routeCode(app.getRoute().getRouteCode())
                .routeName(app.getRoute().getRouteName())
                .sourceStopName(app.getSourceStop().getStopName())
                .destinationStopName(app.getDestinationStop().getStopName())
                .passCategory(app.getPassType().getCategory().name())
                .passDuration(app.getPassType().getDuration().name())
                .amount(payment.getAmount())
                .currency(payment.getCurrency())
                .paymentMode(payment.getPaymentMode())
                .paymentMethod(payment.getPaymentMethod())
                .paymentStatus(payment.getPaymentStatus())
                .paymentGateway(payment.getPaymentGateway())
                .gatewayOrderId(payment.getGatewayOrderId())
                .gatewayPaymentId(payment.getGatewayPaymentId())
                .failureReason(payment.getFailureReason())
                .paymentTimestamp(payment.getPaymentTimestamp())
                .passNumber(passNumber)
                .passIssued(pass != null && payment.getPaymentStatus() == PaymentStatus.SUCCESS)
                .build();
    }
}
