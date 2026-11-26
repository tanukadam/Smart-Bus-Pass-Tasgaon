package com.tasgaon.smartbuspass.model;

/**
 * Bus Pass Validity Durations.
 * A. MONTHLY - 30 Days
 * B. THREE_MONTHS (QUARTERLY) - 90 Days
 */
public enum PassDuration {
    MONTHLY,        // 30 Days validity
    THREE_MONTHS,   // 90 Days validity
    QUARTERLY,      // 90 Days validity (alias)
    ACADEMIC_YEAR   // Legacy duration
}
