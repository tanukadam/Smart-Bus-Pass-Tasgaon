package com.tasgaon.smartbuspass.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO used by the conductor terminal for QR verification exchange and rich UI response.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QrCodeResponse {
    /**
     * QR payload sent from frontend when verifying a pass (accepts qrPayload or qrData).
     */
    private String qrPayload;
    private String qrData;

    /**
     * Journey direction explicitly selected by the conductor before scanning.
     * Must be "OUTWARD" or "RETURN". When null, backend auto-detects from today's record.
     */
    private String requestedTripType;

    /**
     * Verification outcome status:
     * - TRIP_ALLOWED (Green: Trip verified and recorded in requested direction)
     * - DUPLICATE_SCAN (Yellow: Same direction was scanned within cooldown; shown without re-recording)
     * - DIRECTION_ALREADY_SCANNED (Orange: That direction was already done today but cooldown expired)
     * - ALREADY_USED_TODAY (Red: Both OUTWARD and RETURN trips exhausted for today)
     * - EXPIRED (Red: Pass expiry date has elapsed)
     * - INVALID_PASS (Red: Pass ID / QR not recognized or revoked)
     * - PAYMENT_APPROVAL_ISSUE (Red: Pass not approved or unpaid)
     * - ROUTE_MISMATCH (Amber/Red: Pass not valid for current bus route)
     * - VALID (Synonym for TRIP_ALLOWED)
     */
    private String result;

    /**
     * Human‑readable message describing the outcome.
     */
    private String message;

    // Detailed Passenger & Pass Metadata
    private String passNumber;
    private String passengerName;
    private String passengerPhotoUrl;
    private String passCategory;
    private String passType;
    private String routeCode;
    private String routeName;
    private String sourceStop;
    private String destinationStop;
    private String startDate;
    private String expiryDate;

    // Automated Validity Remaining Days
    private Integer remainingDays;
    private String remainingDaysText; // e.g. "30 days remaining", "1 day remaining", "Expired"

    // Verification & Policy Flags
    private String paymentStatus;
    private String passStatus;
    private String tripDate;
    private String tripTime;
    private String previousTripTime;

    // Outward & Return Commute Real-Time Metadata
    private String tripType; // "OUTWARD" or "RETURN"
    private Integer tripNumber; // 1 or 2
    private Integer tripsUsedToday; // 0, 1, 2
    private Integer remainingTripsToday; // 2, 1, 0
    private String outwardTripTime;
    private String returnTripTime;
    private String outwardCommuteTime;
    private String returnCommuteTime;

    public QrCodeResponse(String qrPayload) {
        this.qrPayload = qrPayload;
    }
}
