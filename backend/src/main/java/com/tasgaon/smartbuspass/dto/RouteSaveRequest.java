package com.tasgaon.smartbuspass.dto;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
public class RouteSaveRequest {

    @NotBlank(message = "Route code is required (e.g. SVL-TSG-01)")
    @Size(max = 20, message = "Route code cannot exceed 20 characters")
    private String routeCode;

    @NotBlank(message = "Route name is required")
    @Size(max = 150, message = "Route name cannot exceed 150 characters")
    private String routeName;

    @NotNull(message = "Source stop ID is required")
    private Long sourceStopId;

    @NotNull(message = "Destination stop ID is required")
    private Long destinationStopId;

    @NotNull(message = "Total distance in km is required")
    @DecimalMin(value = "0.1", inclusive = true, message = "Total distance must be positive")
    private BigDecimal totalDistanceKm;

    @NotNull(message = "Approx duration in minutes is required")
    @Min(value = 1, message = "Duration must be at least 1 minute")
    private Integer approxDurationMinutes;

    private Boolean isActive = true;

    /**
     * Complete ordered sequence of stops (including source, intermediates, and destination).
     */
    private List<RouteStopItemRequest> stops;
}
