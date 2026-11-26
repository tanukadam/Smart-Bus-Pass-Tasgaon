-- ====================================================================
-- Smart Bus Pass - Tasgaon Taluka
-- Migration: Add Gateway & Distance Fare Fields to Payments Table
-- ====================================================================

USE smart_bus_pass_tasgaon;

-- 1. Modify payments table to add payment mode, gateway tracking, and timestamps
ALTER TABLE payments
    ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'INR' AFTER amount,
    ADD COLUMN IF NOT EXISTS payment_mode ENUM('DEMO', 'ONLINE') NOT NULL DEFAULT 'DEMO' AFTER payment_gateway,
    ADD COLUMN IF NOT EXISTS gateway_order_id VARCHAR(100) AFTER payment_status,
    ADD COLUMN IF NOT EXISTS gateway_payment_id VARCHAR(100) AFTER gateway_order_id,
    ADD COLUMN IF NOT EXISTS gateway_signature VARCHAR(255) AFTER gateway_payment_id,
    ADD COLUMN IF NOT EXISTS failure_reason VARCHAR(255) AFTER gateway_signature,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER payment_timestamp;

-- 2. Modify payment_status and status columns to VARCHAR to prevent MySQL ENUM truncation
ALTER TABLE pass_applications
    MODIFY COLUMN status VARCHAR(40) NOT NULL DEFAULT 'PENDING_PAYMENT',
    MODIFY COLUMN payment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING';

ALTER TABLE payments
    MODIFY COLUMN payment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    MODIFY COLUMN payment_method VARCHAR(30) NOT NULL;

-- 3. Add indices for fast lookup on order ID and status
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(gateway_order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(payment_status);

