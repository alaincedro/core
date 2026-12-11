ALTER TABLE commerce_orders ADD COLUMN client_id INTEGER;

CREATE INDEX IF NOT EXISTS idx_commerce_orders_org_client
  ON commerce_orders (organization_id, client_id);
