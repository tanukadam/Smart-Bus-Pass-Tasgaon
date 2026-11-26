package com.tasgaon.smartbuspass.model;

/**
 * Verification lifecycle for a newly added bus stop.
 *
 * PENDING_VERIFICATION – stop has been created but an admin has not yet
 *                        physically confirmed the GPS coordinates on-site.
 * VERIFIED            – an admin has visited / confirmed the coordinates.
 * REJECTED            – coordinates were wrong; stop is disabled.
 */
public enum StopVerificationStatus {
    PENDING_VERIFICATION,
    VERIFIED,
    REJECTED
}
