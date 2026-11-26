package com.tasgaon.smartbuspass.model;

/**
 * Application Status throughout the approval and issuance lifecycle.
 */
public enum ApplicationStatus {
    PENDING_PAYMENT,
    PAYMENT_PENDING,
    PAYMENT_SUCCESS,
    PAID_PENDING_APPROVAL, // Payment completed; awaiting Admin verification
    PENDING_APPROVAL,
    APPROVED,              // Approved by Admin
    REJECTED,              // Rejected by Admin
    EXPIRED,
    CANCELLED,
    PENDING_REVIEW,
    DOCS_REJECTED,
    APPROVED_AWAITING_PAYMENT,
    PAYMENT_COMPLETED,
    ISSUED                 // Pass card issued and active
}
