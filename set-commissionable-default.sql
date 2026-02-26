-- Set default value for is_commissionable column on invoice_items table
-- This ensures all items are commissionable by default

-- Add the column if it doesn't exist (with default true)
ALTER TABLE invoice_items 
ADD COLUMN IF NOT EXISTS is_commissionable BOOLEAN DEFAULT true;

-- Update existing rows that have NULL to true
UPDATE invoice_items 
SET is_commissionable = true 
WHERE is_commissionable IS NULL;
