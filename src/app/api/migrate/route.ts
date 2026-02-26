import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Old database credentials
const OLD_DB_URL = 'https://hrcolrcxlonvnnpvlgem.supabase.co';
const OLD_DB_KEY = process.env.OLD_DB_SERVICE_KEY || '';

// New database (from env vars)
const NEW_DB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const NEW_DB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const secret = searchParams.get('secret');
    
    // Simple security check
    if (secret !== 'migrate-databases-2024') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('Starting database migration...');

    // Create clients
    const oldDb = createClient(OLD_DB_URL, OLD_DB_KEY);
    const newDb = createClient(NEW_DB_URL, NEW_DB_KEY);

    // Get existing IDs in new database to avoid duplicates
    const { data: existingTransactions } = await newDb
      .from('transactions')
      .select('mx_payment_id');
    
    const { data: existingInvoices } = await newDb
      .from('invoices')
      .select('mx_invoice_id');

    const existingTransactionIds = new Set(
      existingTransactions?.map(t => t.mx_payment_id) || []
    );
    const existingInvoiceIds = new Set(
      existingInvoices?.map(i => i.mx_invoice_id) || []
    );

    console.log(`Existing in new DB: ${existingTransactionIds.size} transactions, ${existingInvoiceIds.size} invoices`);

    // Fetch all transactions from old database
    console.log('Fetching transactions from old database...');
    const { data: oldTransactions, error: txError } = await oldDb
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: true });

    if (txError) {
      console.error('Error fetching old transactions:', txError);
      return NextResponse.json({ error: 'Failed to fetch old transactions' }, { status: 500 });
    }

    // Filter out duplicates
    const newTransactions = oldTransactions?.filter(
      t => !existingTransactionIds.has(t.mx_payment_id)
    ) || [];

    console.log(`Found ${newTransactions.length} new transactions to migrate`);

    // Insert transactions in batches
    let transactionsMigrated = 0;
    const batchSize = 100;
    
    for (let i = 0; i < newTransactions.length; i += batchSize) {
      const batch = newTransactions.slice(i, i + batchSize);
      const { error: insertError } = await newDb
        .from('transactions')
        .insert(batch);
      
      if (insertError) {
        console.error(`Error inserting transaction batch ${i}:`, insertError);
      } else {
        transactionsMigrated += batch.length;
        console.log(`Migrated ${transactionsMigrated}/${newTransactions.length} transactions`);
      }
    }

    // Fetch all invoices from old database
    console.log('Fetching invoices from old database...');
    const { data: oldInvoices, error: invError } = await oldDb
      .from('invoices')
      .select('*')
      .order('created_at', { ascending: true });

    if (invError) {
      console.error('Error fetching old invoices:', invError);
      return NextResponse.json({ error: 'Failed to fetch old invoices' }, { status: 500 });
    }

    // Filter out duplicates
    const newInvoices = oldInvoices?.filter(
      i => !existingInvoiceIds.has(i.mx_invoice_id)
    ) || [];

    console.log(`Found ${newInvoices.length} new invoices to migrate`);

    // Insert invoices in batches
    let invoicesMigrated = 0;
    
    for (let i = 0; i < newInvoices.length; i += batchSize) {
      const batch = newInvoices.slice(i, i + batchSize);
      const { error: insertError } = await newDb
        .from('invoices')
        .insert(batch);
      
      if (insertError) {
        console.error(`Error inserting invoice batch ${i}:`, insertError);
      } else {
        invoicesMigrated += batch.length;
        console.log(`Migrated ${invoicesMigrated}/${newInvoices.length} invoices`);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Migration completed successfully',
      summary: {
        transactionsMigrated,
        invoicesMigrated,
        totalTransactions: oldTransactions?.length || 0,
        totalInvoices: oldInvoices?.length || 0
      }
    });

  } catch (error) {
    console.error('Migration error:', error);
    return NextResponse.json(
      { 
        error: 'Migration failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
