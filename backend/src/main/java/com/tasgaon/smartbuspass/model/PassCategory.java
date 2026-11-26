package com.tasgaon.smartbuspass.model;

/**
 * Bus Pass Categories for Tasgaon Taluka Transit System.
 * Active Categories:
 * 1. STUDENT
 * 2. SERVICE_PASS
 * 3. PHYSICALLY_DISABLED
 *
 * Legacy categories are retained to preserve historical database records.
 */
public enum PassCategory {
    // Active Categories (Selected in Apply for Bus Pass)
    STUDENT,
    SERVICE_PASS,
    PHYSICALLY_DISABLED,

    // Historical / Legacy values for database backward compatibility
    SENIOR_CITIZEN,
    PHYSICALLY_CHALLENGED, // mapped to PHYSICALLY_DISABLED
    EMPLOYEE_CORPORATE,    // mapped to SERVICE_PASS
    GENERAL,
    EMPLOYEE,
    CORPORATE
}
