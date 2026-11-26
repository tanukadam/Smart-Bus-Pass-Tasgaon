package com.tasgaon.smartbuspass.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

class RazorpayGatewayServiceTest {

    private RazorpayGatewayService gatewayService;

    private final String testKeyId = "rzp_test_1234567890";
    private final String testKeySecret = "SecretKeyForTestMode123";
    private final String testWebhookSecret = "WebhookSecretKey456";

    @BeforeEach
    void setUp() {
        gatewayService = new RazorpayGatewayService();
        ReflectionTestUtils.setField(gatewayService, "keyId", testKeyId);
        ReflectionTestUtils.setField(gatewayService, "keySecret", testKeySecret);
        ReflectionTestUtils.setField(gatewayService, "webhookSecret", testWebhookSecret);
        ReflectionTestUtils.setField(gatewayService, "currency", "INR");
    }

    @Test
    @DisplayName("Should detect configured status when keys are provided")
    void testIsConfigured_Success() {
        assertTrue(gatewayService.isConfigured());
        assertEquals(testKeyId, gatewayService.getKeyId());
    }

    @Test
    @DisplayName("Should detect unconfigured status when keys are empty")
    void testIsConfigured_Empty() {
        ReflectionTestUtils.setField(gatewayService, "keyId", "");
        ReflectionTestUtils.setField(gatewayService, "keySecret", "");

        assertFalse(gatewayService.isConfigured());
        assertNull(gatewayService.getKeyId());
    }

    @Test
    @DisplayName("Should successfully verify authentic Razorpay payment checkout signature")
    void testVerifyPaymentSignature_Valid() throws Exception {
        String orderId = "order_N9z7m0N5P7f8v1";
        String paymentId = "pay_N9z8A1B2C3D4E5";

        // Calculate expected HMAC-SHA256 signature using test secret
        String payload = orderId + "|" + paymentId;
        String validSignature = gatewayService.calculateHmacSha256(payload, testKeySecret);

        assertNotNull(validSignature);
        assertEquals(64, validSignature.length()); // SHA-256 hex is 64 characters

        boolean verified = gatewayService.verifyPaymentSignature(orderId, paymentId, validSignature);
        assertTrue(verified, "Authentic HMAC-SHA256 signature must be verified");
    }

    @Test
    @DisplayName("Should reject forged or tampered Razorpay payment signature")
    void testVerifyPaymentSignature_Invalid() {
        String orderId = "order_N9z7m0N5P7f8v1";
        String paymentId = "pay_N9z8A1B2C3D4E5";
        String forgedSignature = "0000000000000000000000000000000000000000000000000000000000000000";

        boolean verified = gatewayService.verifyPaymentSignature(orderId, paymentId, forgedSignature);
        assertFalse(verified, "Forged signature must be rejected");
    }

    @Test
    @DisplayName("Should successfully verify authentic raw webhook signature")
    void testVerifyWebhookSignature_Valid() throws Exception {
        String rawWebhookBody = "{\"entity\":\"event\",\"event\":\"payment.captured\",\"contains\":[\"payment\"]}";
        String expectedSignature = gatewayService.calculateHmacSha256(rawWebhookBody, testWebhookSecret);

        boolean verified = gatewayService.verifyWebhookSignature(rawWebhookBody, expectedSignature);
        assertTrue(verified, "Authentic webhook signature on raw body must be verified");
    }

    @Test
    @DisplayName("Should reject tampered webhook payload body")
    void testVerifyWebhookSignature_TamperedBody() throws Exception {
        String originalBody = "{\"amount\":1000}";
        String tamperedBody = "{\"amount\":10000}"; // Tampered amount
        String signatureForOriginal = gatewayService.calculateHmacSha256(originalBody, testWebhookSecret);

        boolean verified = gatewayService.verifyWebhookSignature(tamperedBody, signatureForOriginal);
        assertFalse(verified, "Signature from original body must fail on tampered body");
    }
}

