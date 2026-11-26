package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.ShiftType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConductorDTO {
    private Long id;
    private String fullName;
    private String employeeId;
    private String username;
    private String phoneNumber;
    private String email;
    private Boolean isActive;

    // Active or latest duty assignment details
    private Long currentBusId;
    private String currentBusNumber;
    private String currentBusType;
    private Long currentRouteId;
    private String currentRouteName;
    private String currentRouteCode;
    private ShiftType currentShift;
    private LocalDate currentDutyDate;
    private String currentDutyStatus;

    private LocalDateTime createdAt;
}
