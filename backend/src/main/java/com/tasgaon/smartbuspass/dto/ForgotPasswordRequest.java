package com.tasgaon.smartbuspass.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ForgotPasswordRequest {

    @NotBlank(message = "Identifier (Email, Employee ID, Username, or Phone) is required")
    private String identifier;

    private String role;
    private String newPassword;
    private String confirmPassword;
}
