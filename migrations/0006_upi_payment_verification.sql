-- RAAKKY CHICKEN - DYNAMIC UPI QR PAYMENT & DELIVERY VERIFICATION
-- Migration: 0006_upi_payment_verification.sql
-- Shared between App A (Shop/Delivery Verification) and App B (Customer Checkout)
-- Additive-only migration: preserves all existing orders, customer IDs, and foreign keys.

ALTER TABLE orders ADD COLUMN payment_reference TEXT;
ALTER TABLE orders ADD COLUMN payment_initiated_at DATETIME;
ALTER TABLE orders ADD COLUMN payment_confirmation_requested_at DATETIME;
ALTER TABLE orders ADD COLUMN payment_verified_at DATETIME;
ALTER TABLE orders ADD COLUMN payment_verified_by TEXT;
ALTER TABLE orders ADD COLUMN payment_verification_status TEXT
  CHECK(payment_verification_status IN ('unpaid', 'verification_pending', 'paid', 'failed'))
  DEFAULT 'unpaid';

UPDATE orders
SET payment_verification_status = CASE
  WHEN payment_status = 'PAID' THEN 'paid'
  WHEN payment_status = 'FAILED' THEN 'failed'
  ELSE 'unpaid'
END
WHERE payment_verification_status IS NULL
   OR (payment_status = 'PAID' AND payment_verification_status != 'paid');

CREATE INDEX IF NOT EXISTS idx_orders_payment_verification_status
  ON orders(payment_verification_status, created_at DESC);
