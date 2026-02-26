-- Add commission_rate column to user_roles table
ALTER TABLE user_roles
ADD COLUMN commission_rate DECIMAL(5,4) DEFAULT 0.10;

-- Set default 10% for existing NPs
UPDATE user_roles
SET commission_rate = 0.10
WHERE role IN ('np', 'admin');
