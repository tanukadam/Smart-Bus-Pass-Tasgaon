package com.tasgaon.smartbuspass.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PassApplicationRequest {
    @NotNull(message = "Pass type is required")
    private Long passTypeId;

    @NotNull(message = "Source bus stop is required")
    private Long sourceStopId;

    @NotNull(message = "Destination bus stop is required")
    private Long destinationStopId;

    @NotNull(message = "Route is required")
    private Long routeId;

    private String institutionName;
    private String studentIdNumber;
    private String organizationName;
    private String employeeIdNumber;
    private String disabilityIdNumber;
    private LocalDate dateOfBirth;
}
