-- Add MX Merchant Configuration to Dev Database
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/tagyiafmmagmzgeyindt/editor

INSERT INTO mx_merchant_configs (
  user_id,
  merchant_id,
  consumer_key,
  consumer_secret,
  environment,
  is_active
) VALUES (
  'dev-user',
  1,
  'UMOfudB0K4BUtRXumkUywASa',
  'N97WGrcx2+zJsoBwqj09bIgyC40=',
  'production',
  true
);
