package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.ShiftType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConductorSaveRequest {

    @NotBlank(message = "Full name is required")
    private String fullName;

    @NotBlank(message = "Employee ID is required")
    private String employeeId;

    @NotBlank(message = "Username is required")
    private String username;

    @NotBlank(message = "Phone number is required")
    private String phoneNumber;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    // Optional for update, required for create
    private String password;

    // Optional initial duty assignment
    private Long busId;
    private Long routeId;
    private LocalDate dutyDate;
    private ShiftType shift;

    @Builder.Default
    private Boolean isActive = true;
}
