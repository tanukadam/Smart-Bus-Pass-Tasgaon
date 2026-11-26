package com.tasgaon.smartbuspass.dto;

import com.tasgaon.smartbuspass.model.StopVerificationStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

/**
 * Request DTO for the admin to verify or reject a pending bus stop.
 */
@Getter
@Setter
public class BusStopVerifyRequest {

    @NotNull(message = "Verification status is required (VERIFIED or REJECTED)")
    private StopVerificationStatus status;

    /** Optional note explaining the verification outcome. */
    private String note;

    /** Optional corrected latitude if location was adjusted during review. */
    private java.math.BigDecimal correctedLatitude;

    /** Optional corrected longitude if location was adjusted during review. */
    private java.math.BigDecimal correctedLongitude;
}
