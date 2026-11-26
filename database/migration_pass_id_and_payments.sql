-- ====================================================================
-- Smart Bus Pass - Tasgaon Taluka
-- Migration: Add Pass ID, Sequence Table, and Payment Status
-- ====================================================================

USE smart_bus_pass_tasgaon;

-- 1. Pass ID Sequence Table for Atomic, Concurrency-Safe Generation
CREATE TABLE IF NOT EXISTS pass_id_sequence (
    sequence_year INT PRIMARY KEY,
    last_sequence BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Initialize sequence if empty
INSERT IGNORE INTO pass_id_sequence (sequence_year, last_sequence) VALUES (2026, 1);

-- 2. Modify pass_applications table to add pass_id and payment_status
ALTER TABLE pass_applications
    ADD COLUMN IF NOT EXISTS pass_id VARCHAR(30) UNIQUE AFTER application_number,
    ADD COLUMN IF NOT EXISTS payment_status ENUM('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED') NOT NULL DEFAULT 'PENDING' AFTER status;

-- 3. Modify pass_applications status ENUM to include new workflow statuses
ALTER TABLE pass_applications
    MODIFY COLUMN status ENUM(
        'PENDING_PAYMENT',
        'PAYMENT_PENDING',
        'PAYMENT_SUCCESS',
        'PENDING_APPROVAL',
        'APPROVED',
        'REJECTED',
        'EXPIRED',
        'CANCELLED',
        'PENDING_REVIEW',
        'DOCS_REJECTED',
        'APPROVED_AWAITING_PAYMENT',
        'PAYMENT_COMPLETED',
        'ISSUED'
    ) NOT NULL DEFAULT 'PENDING_PAYMENT';

-- 4. Add index for pass_id fast resolution
CREATE INDEX IF NOT EXISTS idx_pa_pass_id ON pass_applications(pass_id);
