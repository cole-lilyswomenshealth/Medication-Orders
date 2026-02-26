-- Create user roles table for access control
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'np', 'staff')),
  full_name VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_roles_clerk_id ON user_roles(clerk_user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_email ON user_roles(email);

-- Add revenue tracking columns to transactions table
ALTER TABLE transactions
ADD COLUMN IF NOT EXISTS assigned_np VARCHAR(100) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS is_new_sale BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS commission_amount DECIMAL(10,2) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS commission_paid BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS commission_paid_at TIMESTAMPTZ DEFAULT NULL;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_transactions_assigned_np ON transactions(assigned_np);
CREATE INDEX IF NOT EXISTS idx_transactions_is_new_sale ON transactions(is_new_sale);

-- Verify columns were added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'transactions' 
  AND column_name IN ('assigned_np', 'is_new_sale', 'commission_amount', 'commission_paid', 'commission_paid_at')
ORDER BY ordinal_position;
