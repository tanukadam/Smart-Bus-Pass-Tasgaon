package com.tasgaon.smartbuspass.model;

/**
 * Category-Specific Document Types.
 */
public enum DocumentType {
    // Student Category
    STUDENT_ID,
    BONAFIDE_CERTIFICATE,
    PASSPORT_PHOTO,

    // Service Pass Category
    EMPLOYEE_ID,
    EMPLOYER_CERTIFICATE,
    HR_VERIFICATION_LETTER,

    // Physically Disabled Category
    DISABILITY_CERTIFICATE,
    UDID_CARD,

    // General / Identity
    AADHAR_CARD,
    ADDRESS_PROOF,
    GOVT_PHOTO_ID
}
