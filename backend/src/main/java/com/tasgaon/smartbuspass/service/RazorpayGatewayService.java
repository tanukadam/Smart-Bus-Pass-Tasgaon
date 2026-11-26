package com.tasgaon.smartbuspass.service;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;

@Slf4j
@Service
public class RazorpayGatewayService {

    @Value("${razorpay.key.id:}")
    private String keyId;

    @Value("${razorpay.key.secret:}")
    private String keySecret;

    @Value("${razorpay.webhook.secret:}")
    private String webhookSecret;

    @Value("${razorpay.currency:INR}")
    private String currency = "INR";

    public boolean isConfigured() {
        return keyId != null && !keyId.trim().isEmpty() && keySecret != null && !keySecret.trim().isEmpty();
    }

    public String getKeyId() {
        return isConfigured() ? keyId : null;
    }

    public String getCurrency() {
        return currency;
    }

    /**
     * Creates a real or test-mode Order on Razorpay servers.
     */
    public String createOrder(BigDecimal amountInRupees, String receipt, Map<String, String> notes) throws RazorpayException {
        if (!isConfigured()) {
            throw new IllegalStateException("Razorpay credentials are not configured on the server. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend environment variables.");
        }

        RazorpayClient client = new RazorpayClient(keyId, keySecret);

        JSONObject orderRequest = new JSONObject();
        // Amount in the smallest currency sub-unit (paise for INR)
        long amountInPaise = amountInRupees.multiply(BigDecimal.valueOf(100)).longValue();
        orderRequest.put("amount", amountInPaise);
        orderRequest.put("currency", currency);
        orderRequest.put("receipt", receipt);
        orderRequest.put("payment_capture", 1);

        if (notes != null && !notes.isEmpty()) {
            JSONObject notesObj = new JSONObject();
            notes.forEach(notesObj::put);
            orderRequest.put("notes", notesObj);
        }

        log.info("Creating Razorpay order for receipt: {}, amount: {} paise", receipt, amountInPaise);
        Order order = client.orders.create(orderRequest);
        String orderId = order.get("id");
        log.info("Created Razorpay order successfully: {}", orderId);
        return orderId;
    }

    /**
     * Cryptographically verifies Checkout signature using HMAC-SHA256 with constant-time equality.
     * signature = HMAC_SHA256(order_id + "|" + razorpay_payment_id, secret)
     */
    public boolean verifyPaymentSignature(String orderId, String paymentId, String providedSignature) {
        if (!isConfigured() || orderId == null || paymentId == null || providedSignature == null) {
            return false;
        }

        try {
            String payload = orderId + "|" + paymentId;
            String expectedSignature = calculateHmacSha256(payload, keySecret);
            return MessageDigest.isEqual(
                    expectedSignature.getBytes(StandardCharsets.UTF_8),
                    providedSignature.trim().getBytes(StandardCharsets.UTF_8)
            );
        } catch (Exception e) {
            log.error("Error verifying Razorpay payment signature: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Cryptographically verifies Razorpay Webhook signature against raw payload body.
     */
    public boolean verifyWebhookSignature(String rawBody, String providedSignature) {
        String secretToUse = (webhookSecret != null && !webhookSecret.trim().isEmpty()) ? webhookSecret : keySecret;
        if (secretToUse == null || secretToUse.trim().isEmpty() || rawBody == null || providedSignature == null) {
            return false;
        }

        try {
            String expectedSignature = calculateHmacSha256(rawBody, secretToUse);
            return MessageDigest.isEqual(
                    expectedSignature.getBytes(StandardCharsets.UTF_8),
                    providedSignature.trim().getBytes(StandardCharsets.UTF_8)
            );
        } catch (Exception e) {
            log.error("Error verifying Razorpay webhook signature: {}", e.getMessage());
            return false;
        }
    }

    public String calculateHmacSha256(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        SecretKeySpec secretKeySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        mac.init(secretKeySpec);
        byte[] rawHmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(rawHmac);
    }
}

