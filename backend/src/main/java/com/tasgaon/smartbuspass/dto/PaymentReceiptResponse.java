package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.PaymentMethod;
import com.tasgaon.smartbuspass.model.PaymentMode;
import com.tasgaon.smartbuspass.model.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentReceiptResponse {
    private Long paymentId;
    private String transactionReference;
    private Long applicationId;
    private String applicationNumber;
    private String passId;
    private String passengerName;
    private String passengerPhone;
    private String routeCode;
    private String routeName;
    private String sourceStopName;
    private String destinationStopName;
    private String passCategory;
    private String passDuration;
    private BigDecimal amount;
    private String currency;
    private PaymentMode paymentMode;
    private PaymentMethod paymentMethod;
    private PaymentStatus paymentStatus;
    private String paymentGateway;
    private String gatewayOrderId;
    private String gatewayPaymentId;
    private String failureReason;
    private LocalDateTime paymentTimestamp;
    private String passNumber;
    private boolean passIssued;
}

