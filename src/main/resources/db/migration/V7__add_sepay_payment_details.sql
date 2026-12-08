ALTER TABLE payments ADD COLUMN gateway VARCHAR(50);
ALTER TABLE payments ADD COLUMN reference_code VARCHAR(100);
ALTER TABLE payments ADD COLUMN transaction_at TIMESTAMPTZ;
ALTER TABLE payments ADD COLUMN result VARCHAR(20) NOT NULL DEFAULT 'UNMATCHED'
    CHECK (result IN ('APPLIED','EXCESS','LATE','UNMATCHED'));
ALTER TABLE payments ADD COLUMN note VARCHAR(255);
CREATE INDEX idx_payments_order ON payments (order_id);
CREATE INDEX idx_payments_result ON payments (result, created_at DESC);
CREATE INDEX idx_orders_payment_expiry ON orders (payment_expires_at)
    WHERE payment_status = 'UNPAID' AND payment_expires_at IS NOT NULL;
