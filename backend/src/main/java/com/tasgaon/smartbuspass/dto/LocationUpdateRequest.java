package com.tasgaon.smartbuspass.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LocationUpdateRequest {
    @NotNull(message = "Bus ID is required")
    private Long busId;

    @NotNull(message = "Latitude is required")
    private BigDecimal latitude;

    @NotNull(message = "Longitude is required")
    private BigDecimal longitude;

    private BigDecimal speedKmph;
    private BigDecimal heading;
    private BigDecimal accuracy;
    private Long routeId;
    private Long conductorId;
    private Long timestamp;
}
