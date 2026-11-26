package com.tasgaon.smartbuspass.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DemoPaymentConfirmRequest {

    @NotNull(message = "Payment ID is required")
    private Long paymentId;

    private boolean simulateSuccess;

    private String failureReason;
}

