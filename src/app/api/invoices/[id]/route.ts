import { NextRequest, NextResponse } from 'next/server';
import { getInvoiceById, getInvoiceItems } from '@/lib/dal';
import { getMXInvoiceDetail } from '@/lib/mx-merchant-client';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const invoiceId = parseInt(id);

    if (isNaN(invoiceId)) {
      return NextResponse.json(
        { error: 'Invalid invoice ID' },
        { status: 400 }
      );
    }

    // Get invoice by mx_invoice_id
    const invoice = await getInvoiceById(invoiceId);
    
    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // Get invoice items using the invoice.id
    let items = await getInvoiceItems(invoice.id);

    // If no items in database, fetch from MX Merchant API
    if (items.length === 0) {
      try {
        const apiData = await getMXInvoiceDetail(invoiceId);
        if (apiData?.purchases && Array.isArray(apiData.purchases)) {
          // Transform API purchases to match our items format
          items = apiData.purchases.map((purchase) => ({
            product_name: purchase.productName,
            quantity: purchase.quantity,
            unit_price: parseFloat(purchase.price || '0'),
            discount_amount: parseFloat(purchase.discountAmount || '0'),
            total_amount: parseFloat(purchase.totalAmount || '0')
          })) as typeof items;
        }
      } catch (error) {
        console.error('Failed to fetch invoice details from API:', error);
      }
    }

    return NextResponse.json({
      ...invoice,
      items
    });
  } catch (error) {
    console.error('Error fetching invoice:', error);
    return NextResponse.json(
      { error: 'Failed to fetch invoice' },
      { status: 500 }
    );
  }
}
