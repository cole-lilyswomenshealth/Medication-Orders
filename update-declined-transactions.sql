-- Update all declined transactions to set ordered_by_provider to false
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/tagyiafmmagmzgeyindt/editor

UPDATE transactions
SET ordered_by_provider = false,
    ordered_by_provider_at = NULL
WHERE status = 'Declined';
