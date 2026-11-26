package com.tasgaon.smartbuspass.service;

import com.tasgaon.smartbuspass.dto.*;
import com.tasgaon.smartbuspass.model.*;
import com.tasgaon.smartbuspass.repository.DigitalPassRepository;
import com.tasgaon.smartbuspass.repository.PassApplicationRepository;
import com.tasgaon.smartbuspass.repository.PaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private PassApplicationRepository applicationRepository;

    @Mock
    private DigitalPassRepository digitalPassRepository;

    @Mock
    private QrCodeGeneratorService qrCodeGeneratorService;

    @Mock
    private RazorpayGatewayService razorpayGatewayService;

    @InjectMocks
    private PaymentService paymentService;

    private User passenger;
    private PassApplication application;
    private Route route;
    private BusStop stop1;
    private BusStop stop2;
    private PassType passType;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(paymentService, "demoEnabled", true);

        passenger = User.builder().id(100L).fullName("Amit Shinde").email("passenger@test.com").phoneNumber("9822005566").build();
        stop1 = BusStop.builder().id(1L).stopName("Tasgaon ST Stand").build();
        stop2 = BusStop.builder().id(2L).stopName("Savlaj Bus Stand").build();

        route = Route.builder().id(5L).routeCode("TSG-SVL-01").routeName("Tasgaon Depot to Savlaj").build();
        passType = PassType.builder().id(1L).category(PassCategory.STUDENT).duration(PassDuration.MONTHLY).discountPercentage(new BigDecimal("66.67")).build();

        application = PassApplication.builder()
                .id(200L)
                .applicationNumber("APP-TSG-2026-999")
                .passId("TBP-2026-000001")
                .passenger(passenger)
                .route(route)
                .sourceStop(stop1)
                .destinationStop(stop2)
                .passType(passType)
                .status(ApplicationStatus.APPROVED_AWAITING_PAYMENT)
                .paymentStatus(PaymentStatus.PENDING)
                .calculatedFare(new BigDecimal("300.00"))
                .build();
    }

    @Test
    @DisplayName("Should initiate payment in PENDING state with unique transaction reference")
    void testInitiatePayment_Success() {
        when(applicationRepository.findById(200L)).thenReturn(Optional.of(application));
        when(paymentRepository.existsByApplicationIdAndPaymentStatus(200L, PaymentStatus.SUCCESS)).thenReturn(false);
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> {
            Payment p = invocation.getArgument(0);
            p.setId(500L);
            return p;
        });

        PaymentInitiateRequest request = PaymentInitiateRequest.builder()
                .applicationId(200L)
                .paymentMode(PaymentMode.DEMO)
                .paymentMethod(PaymentMethod.UPI)
                .build();

        PaymentInitiateResponse response = paymentService.initiatePayment(100L, request);

        assertNotNull(response);
        assertEquals(500L, response.getPaymentId());
        assertEquals(PaymentStatus.PENDING, response.getStatus());
        assertEquals(new BigDecimal("300.00"), response.getAmount());
        assertTrue(response.getTransactionReference().startsWith("TXN-TSG-"));
        assertTrue(response.getGatewayOrderId().startsWith("order_demo_"));
        verify(paymentRepository).save(any(Payment.class));
    }

    @Test
    @DisplayName("Should reject payment initiation by an unauthorized user")
    void testInitiatePayment_UnauthorizedUser() {
        when(applicationRepository.findById(200L)).thenReturn(Optional.of(application));

        PaymentInitiateRequest request = PaymentInitiateRequest.builder()
                .applicationId(200L)
                .paymentMode(PaymentMode.DEMO)
                .paymentMethod(PaymentMethod.UPI)
                .build();

        // Caller is user 999L, but application owner is 100L
        SecurityException ex = assertThrows(SecurityException.class, () ->
                paymentService.initiatePayment(999L, request));

        assertTrue(ex.getMessage().contains("do not own"));
        verify(paymentRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should reject payment initiation for application with rejected documents")
    void testInitiatePayment_DocsRejected() {
        application.setStatus(ApplicationStatus.DOCS_REJECTED);
        when(applicationRepository.findById(200L)).thenReturn(Optional.of(application));

        PaymentInitiateRequest request = PaymentInitiateRequest.builder()
                .applicationId(200L)
                .paymentMode(PaymentMode.DEMO)
                .paymentMethod(PaymentMethod.UPI)
                .build();

        IllegalStateException ex = assertThrows(IllegalStateException.class, () ->
                paymentService.initiatePayment(100L, request));

        assertTrue(ex.getMessage().contains("rejected"));
        verify(paymentRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should reject payment initiation if pass was already issued")
    void testInitiatePayment_AlreadyIssued() {
        application.setStatus(ApplicationStatus.ISSUED);
        when(applicationRepository.findById(200L)).thenReturn(Optional.of(application));

        PaymentInitiateRequest request = PaymentInitiateRequest.builder()
                .applicationId(200L)
                .paymentMode(PaymentMode.DEMO)
                .paymentMethod(PaymentMethod.UPI)
                .build();

        IllegalStateException ex = assertThrows(IllegalStateException.class, () ->
                paymentService.initiatePayment(100L, request));

        assertTrue(ex.getMessage().contains("already been issued"));
    }

    @Test
    @DisplayName("Should confirm demo payment, update status to SUCCESS, and issue pass")
    void testConfirmDemoPayment_SimulateSuccess() throws IOException {
        Payment pendingPayment = Payment.builder()
                .id(501L)
                .application(application)
                .amount(new BigDecimal("300.00"))
                .paymentMode(PaymentMode.DEMO)
                .paymentMethod(PaymentMethod.UPI)
                .paymentStatus(PaymentStatus.PENDING)
                .transactionReference("TXN-TSG-2026-123456")
                .gatewayOrderId("order_demo_123")
                .build();

        when(paymentRepository.findById(501L)).thenReturn(Optional.of(pendingPayment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));
        when(applicationRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        when(qrCodeGeneratorService.generateQrCodeImage(any(), any())).thenReturn("/uploads/qrcodes/demo.png");
        when(digitalPassRepository.save(any(DigitalPass.class))).thenAnswer(i -> {
            DigitalPass dp = i.getArgument(0);
            dp.setId(888L);
            return dp;
        });

        DemoPaymentConfirmRequest confirmReq = DemoPaymentConfirmRequest.builder()
                .paymentId(501L)
                .simulateSuccess(true)
                .build();

        PaymentReceiptResponse receipt = paymentService.confirmDemoPayment(100L, confirmReq);

        assertNotNull(receipt);
        assertEquals(PaymentStatus.SUCCESS, receipt.getPaymentStatus());
        assertEquals(ApplicationStatus.ISSUED, application.getStatus());
        assertTrue(receipt.isPassIssued());
        assertNotNull(receipt.getPassNumber());
        verify(digitalPassRepository).save(any(DigitalPass.class));
    }

    @Test
    @DisplayName("Should record FAILED payment on simulated decline without issuing digital pass")
    void testConfirmDemoPayment_SimulateFailure() throws IOException {
        Payment pendingPayment = Payment.builder()
                .id(502L)
                .application(application)
                .amount(new BigDecimal("300.00"))
                .paymentMode(PaymentMode.DEMO)
                .paymentMethod(PaymentMethod.UPI)
                .paymentStatus(PaymentStatus.PENDING)
                .transactionReference("TXN-TSG-2026-654321")
                .build();

        when(paymentRepository.findById(502L)).thenReturn(Optional.of(pendingPayment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));

        DemoPaymentConfirmRequest confirmReq = DemoPaymentConfirmRequest.builder()
                .paymentId(502L)
                .simulateSuccess(false)
                .failureReason("Bank servers unavailable")
                .build();

        PaymentReceiptResponse receipt = paymentService.confirmDemoPayment(100L, confirmReq);

        assertNotNull(receipt);
        assertEquals(PaymentStatus.FAILED, receipt.getPaymentStatus());
        assertEquals("Bank servers unavailable", receipt.getFailureReason());
        // Application remains APPROVED_AWAITING_PAYMENT for retry
        assertEquals(ApplicationStatus.APPROVED_AWAITING_PAYMENT, application.getStatus());
        assertFalse(receipt.isPassIssued());
        verify(digitalPassRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should successfully verify Razorpay payment with valid signature and issue pass")
    void testVerifyRazorpayPayment_ValidSignature() throws IOException {
        Payment onlinePayment = Payment.builder()
                .id(503L)
                .application(application)
                .amount(new BigDecimal("300.00"))
                .paymentMode(PaymentMode.ONLINE)
                .paymentGateway("RAZORPAY")
                .paymentMethod(PaymentMethod.DEBIT_CARD)
                .paymentStatus(PaymentStatus.PENDING)
                .gatewayOrderId("order_Rzp12345")
                .transactionReference("TXN-TSG-2026-999888")
                .build();

        when(paymentRepository.findById(503L)).thenReturn(Optional.of(onlinePayment));
        when(razorpayGatewayService.isConfigured()).thenReturn(true);
        when(razorpayGatewayService.verifyPaymentSignature("order_Rzp12345", "pay_Rzp98765", "valid_sig")).thenReturn(true);
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));
        when(applicationRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        when(qrCodeGeneratorService.generateQrCodeImage(any(), any())).thenReturn("/uploads/qrcodes/rzp.png");
        when(digitalPassRepository.save(any(DigitalPass.class))).thenAnswer(i -> {
            DigitalPass dp = i.getArgument(0);
            dp.setId(889L);
            return dp;
        });

        RazorpayVerifyRequest verifyReq = RazorpayVerifyRequest.builder()
                .paymentId(503L)
                .razorpayOrderId("order_Rzp12345")
                .razorpayPaymentId("pay_Rzp98765")
                .razorpaySignature("valid_sig")
                .build();

        PaymentReceiptResponse receipt = paymentService.verifyRazorpayPayment(100L, verifyReq);

        assertNotNull(receipt);
        assertEquals(PaymentStatus.SUCCESS, receipt.getPaymentStatus());
        assertEquals("pay_Rzp98765", receipt.getGatewayPaymentId());
        assertTrue(receipt.isPassIssued());
        verify(digitalPassRepository).save(any(DigitalPass.class));
    }

    @Test
    @DisplayName("Should reject Razorpay payment and mark FAILED when cryptographic signature is invalid")
    void testVerifyRazorpayPayment_InvalidSignature() {
        Payment onlinePayment = Payment.builder()
                .id(504L)
                .application(application)
                .amount(new BigDecimal("300.00"))
                .paymentMode(PaymentMode.ONLINE)
                .paymentGateway("RAZORPAY")
                .paymentMethod(PaymentMethod.DEBIT_CARD)
                .paymentStatus(PaymentStatus.PENDING)
                .gatewayOrderId("order_Rzp12345")
                .transactionReference("TXN-TSG-2026-999888")
                .build();

        when(paymentRepository.findById(504L)).thenReturn(Optional.of(onlinePayment));
        when(razorpayGatewayService.isConfigured()).thenReturn(true);
        when(razorpayGatewayService.verifyPaymentSignature("order_Rzp12345", "pay_Rzp98765", "forged_sig")).thenReturn(false);

        RazorpayVerifyRequest verifyReq = RazorpayVerifyRequest.builder()
                .paymentId(504L)
                .razorpayOrderId("order_Rzp12345")
                .razorpayPaymentId("pay_Rzp98765")
                .razorpaySignature("forged_sig")
                .build();

        SecurityException ex = assertThrows(SecurityException.class, () ->
                paymentService.verifyRazorpayPayment(100L, verifyReq));

        assertTrue(ex.getMessage().contains("signature"));
        assertEquals(PaymentStatus.FAILED, onlinePayment.getPaymentStatus());
        verify(paymentRepository).save(onlinePayment);
        verify(digitalPassRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should cancel pending payment cleanly when dismissed by user")
    void testCancelPayment_Success() {
        Payment pendingPayment = Payment.builder()
                .id(505L)
                .application(application)
                .amount(new BigDecimal("300.00"))
                .paymentStatus(PaymentStatus.PENDING)
                .build();

        when(paymentRepository.findById(505L)).thenReturn(Optional.of(pendingPayment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));

        PaymentReceiptResponse res = paymentService.cancelPayment(100L, 505L, "Dismissed checkout popup");

        assertEquals(PaymentStatus.CANCELLED, res.getPaymentStatus());
        assertEquals("Dismissed checkout popup", res.getFailureReason());
    }
}

