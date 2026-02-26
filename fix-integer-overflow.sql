-- Fix integer overflow issues in Dev Database
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/tagyiafmmagmzgeyindt/editor

-- Change mx_payment_id from INTEGER to BIGINT
ALTER TABLE transactions 
ALTER COLUMN mx_payment_id TYPE BIGINT;

-- Also fix other potentially large IDs
ALTER TABLE invoices 
ALTER COLUMN mx_invoice_id TYPE BIGINT;

ALTER TABLE invoice_items 
ALTER COLUMN mx_purchase_id TYPE BIGINT;

ALTER TABLE sync_logs 
ALTER COLUMN last_processed_invoice_id TYPE BIGINT,
ALTER COLUMN last_processed_payment_id TYPE BIGINT;
