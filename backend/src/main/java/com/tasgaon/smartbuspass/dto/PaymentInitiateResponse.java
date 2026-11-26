package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.PaymentMethod;
import com.tasgaon.smartbuspass.model.PaymentMode;
import com.tasgaon.smartbuspass.model.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentInitiateResponse {
    private Long paymentId;
    private String transactionReference;
    private Long applicationId;
    private String applicationNumber;
    private String passId;
    private BigDecimal amount;
    private String currency;
    private PaymentMode paymentMode;
    private PaymentMethod paymentMethod;
    private PaymentStatus status;
    private String gatewayOrderId;
    private String razorpayKeyId;
    private String customerName;
    private String customerEmail;
    private String customerContact;
    private String description;
}

