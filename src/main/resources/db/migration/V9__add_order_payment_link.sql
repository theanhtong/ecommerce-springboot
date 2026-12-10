ALTER TABLE orders ADD COLUMN payment_link_token_hash VARCHAR(64);
ALTER TABLE orders ADD COLUMN payment_extended BOOLEAN NOT NULL DEFAULT false;
CREATE UNIQUE INDEX uk_orders_payment_link_token_hash ON orders (payment_link_token_hash);
