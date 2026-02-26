import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { MXMerchantClient } from '@/lib/mx-merchant-client';
import { DAL } from '@/lib/dal';

export async function POST(request: NextRequest) {
  try {
    const { invoiceId } = await request.json();

    if (!invoiceId) {
      return NextResponse.json(
        { error: 'Invoice ID is required' },
        { status: 400 }
      );
    }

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

    // Get the invoice from database
    const { data: invoice } = await supabaseAdmin
      .from('invoices')
      .select('id, mx_invoice_id')
      .eq('mx_invoice_id', invoiceId)
      .single();

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found in database' },
        { status: 404 }
      );
    }

    // Fetch invoice details from MX Merchant
    const mxClient = new MXMerchantClient(
      config.consumer_key,
      config.consumer_secret,
      config.environment as 'sandbox' | 'production'
    );

    const invoiceDetail = await mxClient.getInvoiceDetail(invoiceId);

    if (!invoiceDetail?.purchases) {
      return NextResponse.json(
        { error: 'No items found for this invoice' },
        { status: 404 }
      );
    }

    // Insert items
    const result = await DAL.insertInvoiceItems(invoice.id, invoiceDetail.purchases);

    return NextResponse.json({
      success: true,
      itemsInserted: result.success,
      itemsFailed: result.failed,
      errors: result.errors
    });

  } catch (error) {
    console.error('Sync invoice items error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
