-- Add "Order Saved" columns to transactions table
ALTER TABLE transactions
ADD COLUMN IF NOT EXISTS order_saved boolean DEFAULT NULL,
ADD COLUMN IF NOT EXISTS order_saved_at timestamptz DEFAULT NULL;

-- Add "Order Saved" columns to invoices table
ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS order_saved boolean DEFAULT NULL,
ADD COLUMN IF NOT EXISTS order_saved_at timestamptz DEFAULT NULL;

-- Verify the columns were added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'transactions' 
  AND column_name IN ('order_saved', 'order_saved_at')
ORDER BY ordinal_position;

SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'invoices' 
  AND column_name IN ('order_saved', 'order_saved_at')
ORDER BY ordinal_position;
