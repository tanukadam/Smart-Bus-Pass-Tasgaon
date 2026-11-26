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
public class AuthRequest {

    @NotBlank(message = "Identifier (Email, Phone, Employee ID, or Username) is required")
    private String username;

    @NotBlank(message = "Password is required")
    private String password;

    private String role;
}
