-- Add MX Merchant configuration to dev database
-- Run this on your dev database: https://tagyiafmmagmzgeyindt.supabase.co

INSERT INTO mx_merchant_configs (
  user_id,
  consumer_key,
  consumer_secret,
  environment,
  is_active,
  created_at,
  updated_at
) VALUES (
  'system',
  'UMOfudB0K4BUtRXumkUywASa',
  'N97WGrcx2+zJsoBwqj09bIgyC40=',
  'production',
  true,
  NOW(),
  NOW()
)
ON CONFLICT (user_id) 
DO UPDATE SET
  consumer_key = EXCLUDED.consumer_key,
  consumer_secret = EXCLUDED.consumer_secret,
  environment = EXCLUDED.environment,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();

-- Verify it was added
SELECT * FROM mx_merchant_configs WHERE is_active = true;
