-- Database Schema for Automation Project
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_user_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invoices table
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mx_invoice_id INTEGER NOT NULL UNIQUE,
  invoice_number INTEGER NOT NULL,
  customer_name TEXT,
  customer_number TEXT,
  customer_email TEXT,
  invoice_date TIMESTAMPTZ,
  due_date TIMESTAMPTZ,
  api_created TIMESTAMPTZ,
  status TEXT,
  subtotal_amount DECIMAL(10, 2),
  tax_amount DECIMAL(10, 2),
  discount_amount DECIMAL(10, 2),
  total_amount DECIMAL(10, 2),
  balance DECIMAL(10, 2),
  paid_amount DECIMAL(10, 2),
  currency TEXT,
  receipt_number TEXT,
  quantity INTEGER,
  return_quantity INTEGER,
  return_status TEXT,
  source_type TEXT,
  type TEXT,
  terms TEXT,
  memo TEXT,
  is_tax_exempt BOOLEAN DEFAULT FALSE,
  merchant_id INTEGER,
  raw_data JSONB,
  data_sent_status TEXT DEFAULT 'pending',
  data_sent_at TIMESTAMPTZ,
  data_sent_notes TEXT,
  ordered_by_provider_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invoice items table
CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  mx_purchase_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER,
  unit_price DECIMAL(10, 2),
  subtotal_amount DECIMAL(10, 2),
  tax_amount DECIMAL(10, 2),
  discount_amount DECIMAL(10, 2),
  price_discount_amount DECIMAL(10, 2),
  total_amount DECIMAL(10, 2),
  quantity_returned INTEGER,
  tracking_number INTEGER,
  api_created TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- MX Merchant configs table
CREATE TABLE IF NOT EXISTS mx_merchant_configs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  merchant_id INTEGER NOT NULL,
  consumer_key TEXT NOT NULL,
  consumer_secret TEXT NOT NULL,
  environment TEXT DEFAULT 'production',
  webhook_secret TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mx_payment_id INTEGER NOT NULL UNIQUE,
  amount DECIMAL(10, 2) NOT NULL,
  transaction_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL,
  mx_invoice_number INTEGER,
  invoice_id UUID REFERENCES invoices(id),
  client_reference TEXT,
  customer_name TEXT,
  customer_code TEXT,
  auth_code TEXT,
  auth_message TEXT,
  response_code INTEGER,
  reference_number TEXT,
  card_type TEXT,
  card_last4 TEXT,
  card_token TEXT,
  currency TEXT,
  tax_amount DECIMAL(10, 2),
  surcharge_amount DECIMAL(10, 2),
  surcharge_label TEXT,
  refunded_amount DECIMAL(10, 2),
  settled_amount DECIMAL(10, 2),
  tender_type TEXT,
  transaction_type TEXT,
  source TEXT,
  batch TEXT,
  merchant_id INTEGER,
  raw_data JSONB,
  ordered_by_provider BOOLEAN,
  ordered_by_provider_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sync logs table
CREATE TABLE IF NOT EXISTS sync_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sync_type TEXT NOT NULL,
  status TEXT NOT NULL,
  records_processed INTEGER DEFAULT 0,
  records_failed INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  api_calls_made INTEGER DEFAULT 0,
  last_processed_invoice_id INTEGER,
  last_processed_payment_id INTEGER,
  transactions_processed INTEGER DEFAULT 0,
  transactions_failed INTEGER DEFAULT 0
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_invoices_mx_invoice_id ON invoices(mx_invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_customer_name ON invoices(customer_name);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_date ON invoices(invoice_date);
CREATE INDEX IF NOT EXISTS idx_invoices_data_sent_status ON invoices(data_sent_status);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_mx_purchase_id ON invoice_items(mx_purchase_id);

CREATE INDEX IF NOT EXISTS idx_transactions_mx_payment_id ON transactions(mx_payment_id);
CREATE INDEX IF NOT EXISTS idx_transactions_transaction_date ON transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_invoice_id ON transactions(invoice_id);
CREATE INDEX IF NOT EXISTS idx_transactions_customer_name ON transactions(customer_name);

CREATE INDEX IF NOT EXISTS idx_sync_logs_sync_type ON sync_logs(sync_type);
CREATE INDEX IF NOT EXISTS idx_sync_logs_started_at ON sync_logs(started_at);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_mx_merchant_configs_updated_at BEFORE UPDATE ON mx_merchant_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
