-- Check declined transactions status
-- Run this in Supabase SQL Editor to see what's in the database

SELECT 
  mx_payment_id,
  status,
  ordered_by_provider,
  ordered_by_provider_at
FROM transactions
WHERE status = 'Declined'
LIMIT 10;
