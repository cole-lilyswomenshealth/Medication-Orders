-- Set default value for is_commissionable to FALSE (unchecked by default)
-- Update existing items to be unchecked

-- Update the column default to false
ALTER TABLE invoice_items 
ALTER COLUMN is_commissionable SET DEFAULT false;

-- Update all existing rows to false (unchecked)
UPDATE invoice_items 
SET is_commissionable = false;
