-- Inventory Management System Schema
-- Created: February 18, 2026

-- Products/Items table
CREATE TABLE IF NOT EXISTS inventory_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(100) NOT NULL, -- medications, supplies, equipment
  unit_of_measure VARCHAR(50) NOT NULL, -- vials, boxes, units, ml, etc
  cost_per_unit DECIMAL(10,2) NOT NULL DEFAULT 0,
  reorder_point INTEGER NOT NULL DEFAULT 0, -- alert when quantity falls below this
  reorder_quantity INTEGER NOT NULL DEFAULT 0, -- suggested reorder amount
  supplier_name VARCHAR(255),
  supplier_contact TEXT,
  requires_expiration_tracking BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Current inventory levels (real-time stock)
CREATE TABLE IF NOT EXISTS inventory_stock (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES inventory_products(id) ON DELETE CASCADE,
  quantity_on_hand INTEGER NOT NULL DEFAULT 0,
  location VARCHAR(100) DEFAULT 'Main Storage', -- storage location
  lot_number VARCHAR(100), -- for medications/batch tracking
  expiration_date DATE, -- for items that expire
  received_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT positive_quantity CHECK (quantity_on_hand >= 0)
);

-- Inventory transactions (audit trail)
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES inventory_products(id) ON DELETE CASCADE,
  stock_id UUID REFERENCES inventory_stock(id) ON DELETE SET NULL,
  transaction_type VARCHAR(50) NOT NULL, -- received, dispensed, adjusted, expired, returned, damaged
  quantity_change INTEGER NOT NULL, -- positive for additions, negative for deductions
  quantity_before INTEGER NOT NULL,
  quantity_after INTEGER NOT NULL,
  unit_cost DECIMAL(10,2),
  total_value DECIMAL(10,2),
  transaction_date TIMESTAMPTZ DEFAULT NOW(),
  performed_by VARCHAR(255), -- user who performed the action
  related_patient_name VARCHAR(255), -- if dispensed to a patient
  related_transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL, -- link to payment transaction
  related_invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL, -- link to invoice
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_inventory_products_category ON inventory_products(category);
CREATE INDEX IF NOT EXISTS idx_inventory_products_active ON inventory_products(is_active);
CREATE INDEX IF NOT EXISTS idx_inventory_stock_product ON inventory_stock(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_stock_expiration ON inventory_stock(expiration_date);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_product ON inventory_transactions(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_date ON inventory_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_type ON inventory_transactions(transaction_type);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_inventory_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER inventory_products_updated_at
  BEFORE UPDATE ON inventory_products
  FOR EACH ROW
  EXECUTE FUNCTION update_inventory_updated_at();

CREATE TRIGGER inventory_stock_updated_at
  BEFORE UPDATE ON inventory_stock
  FOR EACH ROW
  EXECUTE FUNCTION update_inventory_updated_at();

-- View for current stock levels with product details
CREATE OR REPLACE VIEW inventory_current_stock AS
SELECT 
  p.id as product_id,
  p.sku,
  p.name as product_name,
  p.category,
  p.unit_of_measure,
  p.cost_per_unit,
  p.reorder_point,
  p.reorder_quantity,
  COALESCE(SUM(s.quantity_on_hand), 0) as total_quantity,
  COALESCE(SUM(s.quantity_on_hand * p.cost_per_unit), 0) as total_value,
  CASE 
    WHEN COALESCE(SUM(s.quantity_on_hand), 0) = 0 THEN 'out_of_stock'
    WHEN COALESCE(SUM(s.quantity_on_hand), 0) <= p.reorder_point THEN 'low_stock'
    ELSE 'in_stock'
  END as stock_status,
  MIN(s.expiration_date) as nearest_expiration,
  p.is_active
FROM inventory_products p
LEFT JOIN inventory_stock s ON p.id = s.product_id
WHERE p.is_active = true
GROUP BY p.id, p.sku, p.name, p.category, p.unit_of_measure, p.cost_per_unit, p.reorder_point, p.reorder_quantity, p.is_active;

-- View for expiring items (within 90 days)
CREATE OR REPLACE VIEW inventory_expiring_soon AS
SELECT 
  p.id as product_id,
  p.sku,
  p.name as product_name,
  p.category,
  s.quantity_on_hand,
  s.lot_number,
  s.expiration_date,
  s.location,
  EXTRACT(DAY FROM (s.expiration_date - CURRENT_DATE)) as days_until_expiration
FROM inventory_products p
JOIN inventory_stock s ON p.id = s.product_id
WHERE s.expiration_date IS NOT NULL
  AND s.expiration_date <= CURRENT_DATE + INTERVAL '90 days'
  AND s.quantity_on_hand > 0
  AND p.is_active = true
ORDER BY s.expiration_date ASC;
