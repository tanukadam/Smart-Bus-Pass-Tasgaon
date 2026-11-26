package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.PaymentMethod;
import com.tasgaon.smartbuspass.model.PaymentMode;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentInitiateRequest {

    @NotNull(message = "Application ID is required")
    private Long applicationId;

    @NotNull(message = "Payment mode (DEMO or ONLINE) is required")
    private PaymentMode paymentMode;

    @NotNull(message = "Payment method (UPI, DEBIT_CARD, etc.) is required")
    private PaymentMethod paymentMethod;
}

