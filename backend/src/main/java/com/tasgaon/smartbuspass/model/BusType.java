package com.tasgaon.smartbuspass.model;

public enum BusType {
    /** Standard bus for regular passengers */
    ORDINARY,
    /** Express service with limited stops */
    EXPRESS,
    /** Fully electric bus */
    ELECTRIC,
    // Legacy types kept for backward compatibility (no longer offered in UI)
    @Deprecated
    SEMI_LUXURY,
    @Deprecated
    STUDENT_SPECIAL
}
