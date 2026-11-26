package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.BusStatus;
import com.tasgaon.smartbuspass.model.BusType;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for creating and updating a Bus entity.
 * Validation constraints are applied here so the service can trust the input.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BusSaveRequest {
    @NotBlank(message = "Bus registration number is required")
    @Size(max = 30, message = "Registration number must be at most 30 characters")
    private String busNumber;

    @NotNull(message = "Bus type is required")
    private BusType busType;

    @NotNull(message = "Seating capacity is required")
    @Positive(message = "Seating capacity must be greater than zero")
    private Integer totalSeats;

    /**
     * ID of the route to assign the bus to. Can be null for unassigned.
     */
    private Long routeId;

    /**
     * Vehicle status. Defaults to AT_DEPOT if null.
     */
    private BusStatus status;
}