-- Revert transaction dates back by removing the extra day we added
-- This subtracts one day from all transaction_date values

UPDATE transactions
SET transaction_date = transaction_date - INTERVAL '1 day'
WHERE transaction_date IS NOT NULL;

-- Verify the update
SELECT 
  mx_payment_id,
  transaction_date,
  customer_name,
  amount,
  status
FROM transactions
ORDER BY transaction_date DESC
LIMIT 10;
