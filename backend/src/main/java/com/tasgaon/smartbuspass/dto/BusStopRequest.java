package com.tasgaon.smartbuspass.dto;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Request DTO for creating a new bus stop via the admin API.
 * All coordinates must come from an actual map selection – never guessed.
 */
@Getter
@Setter
public class BusStopRequest {

    @NotBlank(message = "Stop name is required")
    @Size(min = 3, max = 100, message = "Stop name must be between 3 and 100 characters")
    private String stopName;

    @NotNull(message = "Village ID is required")
    @Positive(message = "Village ID must be a positive number")
    private Long villageId;

    @NotNull(message = "Latitude is required")
    @DecimalMin(value = "-90.0", inclusive = true, message = "Latitude must be >= -90")
    @DecimalMax(value = "90.0",  inclusive = true, message = "Latitude must be <= 90")
    private BigDecimal latitude;

    @NotNull(message = "Longitude is required")
    @DecimalMin(value = "-180.0", inclusive = true, message = "Longitude must be >= -180")
    @DecimalMax(value = "180.0",  inclusive = true, message = "Longitude must be <= 180")
    private BigDecimal longitude;

    @Size(max = 150, message = "Landmark must be at most 150 characters")
    private String landmark;

    private boolean isMajorHub = false;
}
