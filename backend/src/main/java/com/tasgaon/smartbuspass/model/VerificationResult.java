package com.tasgaon.smartbuspass.model;

/**
 * Conductor QR Scan and Verification Status Outcomes.
 */
public enum VerificationResult {
    TRIP_ALLOWED,            // Valid pass & trip allowed in requested direction -> ALLOW TRIP (Green)
    VALID,                   // Synonym for TRIP_ALLOWED
    ALREADY_USED_TODAY,      // Both outward and return trips used today -> REJECT TRIP (Red)
    DUPLICATE_SCAN,          // Same direction scanned again within cooldown window (not a real rejection)
    DIRECTION_ALREADY_SCANNED, // Outward or Return already recorded for today but can be shown as duplicate warning
    EXPIRED,                 // Pass date has lapsed -> EXPIRED PASS (Red)
    INVALID_PASS,            // Pass not found or cancelled -> INVALID PASS (Red)
    PAYMENT_APPROVAL_ISSUE,  // Not approved or payment not verified -> PENDING ISSUE (Red)
    ROUTE_MISMATCH           // Pass not valid for scanned bus route -> ROUTE MISMATCH (Amber/Red)
}
