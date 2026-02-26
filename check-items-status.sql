-- Check the commissionable status of items for the test invoices
SELECT 
  i.customer_name,
  t.assigned_np,
  t.commission_amount,
  ii.product_name,
  ii.total_amount,
  ii.is_commissionable
FROM transactions t
JOIN invoices i ON i.id = t.invoice_id
LEFT JOIN invoice_items ii ON ii.invoice_id = t.invoice_id
WHERE t.customer_name IN ('Joe PRENDERGAST', 'Philip Puckett')
AND t.assigned_np IS NOT NULL
ORDER BY t.customer_name, ii.product_name;
