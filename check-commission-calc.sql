-- Check commission calculation for the two test invoices
SELECT 
  t.id as transaction_id,
  t.customer_name,
  t.assigned_np,
  t.amount as transaction_amount,
  t.commission_amount,
  t.is_new_sale,
  t.invoice_id,
  (
    SELECT COALESCE(SUM(ii.total_amount), 0)
    FROM invoice_items ii
    WHERE ii.invoice_id = t.invoice_id
    AND ii.is_commissionable = true
  ) as commissionable_total,
  (
    SELECT COALESCE(SUM(ii.total_amount * 0.10), 0)
    FROM invoice_items ii
    WHERE ii.invoice_id = t.invoice_id
    AND ii.is_commissionable = true
  ) as calculated_commission
FROM transactions t
WHERE t.customer_name IN ('Joe PRENDERGAST', 'Philip Puckett')
AND t.assigned_np IS NOT NULL
ORDER BY t.customer_name;
