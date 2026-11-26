package com.tasgaon.smartbuspass.dto;

import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RouteStopItemRequest {
    @NotNull(message = "Stop ID is required")
    private Long stopId;

    @NotNull(message = "Stop sequence is required")
    private Integer sequence;

    private BigDecimal distanceFromSourceKm;
    private BigDecimal standardFare;
}
