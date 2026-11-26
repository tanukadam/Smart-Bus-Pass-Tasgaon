package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.PaymentMethod;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentRequest {
    @NotNull(message = "Application ID is required")
    private Long applicationId;

    @NotNull(message = "Payment method is required")
    private PaymentMethod paymentMethod;
}
