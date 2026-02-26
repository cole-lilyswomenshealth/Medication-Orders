import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { MXMerchantClient } from '@/lib/mx-merchant-client';
import { DAL } from '@/lib/dal';

export async function POST() {
  try {
    console.log('Starting bulk invoice items sync...');

    // Get MX config
    const { data: config } = await supabaseAdmin
      .from('mx_merchant_configs')
      .select('*')
      .eq('is_active', true)
      .single();

    if (!config) {
      return NextResponse.json(
        { error: 'MX Merchant config not found' },
        { status: 400 }
      );
    }

    // Get all invoices without items
    const { data: invoicesWithoutItems } = await supabaseAdmin
      .from('invoices')
      .select('id, mx_invoice_id')
      .not('mx_invoice_id', 'is', null);

    if (!invoicesWithoutItems || invoicesWithoutItems.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No invoices to sync',
        synced: 0
      });
    }

    // Check which ones don't have items
    const invoiceIds = invoicesWithoutItems.map(i => i.id);
    const { data: existingItems } = await supabaseAdmin
      .from('invoice_items')
      .select('invoice_id')
      .in('invoice_id', invoiceIds);

    const invoicesWithItemsSet = new Set(existingItems?.map(i => i.invoice_id) || []);
    const invoicesNeedingItems = invoicesWithoutItems.filter(i => !invoicesWithItemsSet.has(i.id));

    console.log(`Found ${invoicesNeedingItems.length} invoices without items`);

    const mxClient = new MXMerchantClient(
      config.consumer_key,
      config.consumer_secret,
      config.environment as 'sandbox' | 'production'
    );

    let synced = 0;
    let failed = 0;
    const errors: string[] = [];

    // Process in batches to avoid timeout
    const batchSize = 50;
    for (let i = 0; i < invoicesNeedingItems.length; i += batchSize) {
      const batch = invoicesNeedingItems.slice(i, i + batchSize);
      
      for (const invoice of batch) {
        try {
          const invoiceDetail = await mxClient.getInvoiceDetail(invoice.mx_invoice_id);
          if (invoiceDetail?.purchases) {
            await DAL.insertInvoiceItems(invoice.id, invoiceDetail.purchases);
            synced++;
          }
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          failed++;
          errors.push(`Invoice ${invoice.mx_invoice_id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
          console.error(`Failed to sync items for invoice ${invoice.mx_invoice_id}:`, error);
        }
      }

      console.log(`Progress: ${synced}/${invoicesNeedingItems.length} synced`);
    }

    return NextResponse.json({
      success: true,
      message: `Synced items for ${synced} invoices`,
      synced,
      failed,
      total: invoicesNeedingItems.length,
      errors: errors.slice(0, 10)
    });

  } catch (error) {
    console.error('Bulk sync error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
