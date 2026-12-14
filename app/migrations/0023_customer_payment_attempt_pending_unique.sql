-- Prevent concurrent pending checkout sessions for the same order.
CREATE UNIQUE INDEX IF NOT EXISTS idx_customer_payment_one_pending_attempt_per_order
  ON commerce_payment_attempts (organization_id, order_id)
  WHERE status = 'pending';
