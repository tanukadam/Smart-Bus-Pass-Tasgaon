package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.VerificationResult;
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
public class VerificationResponse {
    private VerificationResult result;
    private String message;
    private String passNumber;
    private String passengerName;
    private String passengerPhotoUrl;
    private String passCategory;
    private String routeCode;
    private String routeName;
    private String sourceStop;
    private String destinationStop;
    private LocalDate startDate;
    private LocalDate expiryDate;
    private LocalDateTime scannedAt;
}
