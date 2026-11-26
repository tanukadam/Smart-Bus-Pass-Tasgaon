package com.tasgaon.smartbuspass.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerifyPassRequest {
    @NotBlank(message = "QR Payload or Pass Number is required")
    private String qrData;

    private Long busId;
    private BigDecimal scanLatitude;
    private BigDecimal scanLongitude;
}
