-- Check how many invoices have items
SELECT 
  (SELECT COUNT(*) FROM invoices) as total_invoices,
  (SELECT COUNT(DISTINCT invoice_id) FROM invoice_items) as invoices_with_items,
  (SELECT COUNT(*) FROM invoice_items) as total_items;

-- Show invoices without items (first 10)
SELECT i.mx_invoice_id, i.invoice_number, i.customer_name
FROM invoices i
LEFT JOIN invoice_items ii ON i.id = ii.invoice_id
WHERE ii.id IS NULL
LIMIT 10;
