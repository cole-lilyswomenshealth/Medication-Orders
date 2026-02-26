import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { invoice_id } = await request.json();

    if (!invoice_id) {
      return NextResponse.json(
        { error: 'Invoice ID is required' },
        { status: 400 }
      );
    }

    // Find all transactions for this invoice where is_new_sale=true and assigned_np is not null
    const { data: transactions, error: txError } = await supabaseAdmin
      .from('transactions')
      .select('id, invoice_id, assigned_np, is_new_sale')
      .eq('invoice_id', invoice_id)
      .eq('is_new_sale', true)
      .not('assigned_np', 'is', null);

    if (txError) {
      console.error('Error fetching transactions:', txError);
      return NextResponse.json(
        { error: 'Failed to fetch transactions' },
        { status: 500 }
      );
    }

    if (!transactions || transactions.length === 0) {
      // No transactions to recalculate
      return NextResponse.json({ 
        success: true, 
        message: 'No transactions found for recalculation',
        updated: 0
      });
    }

    // Get commissionable items for this invoice
    const { data: items, error: itemsError } = await supabaseAdmin
      .from('invoice_items')
      .select('total_amount, is_commissionable')
      .eq('invoice_id', invoice_id);

    if (itemsError) {
      console.error('Error fetching invoice items:', itemsError);
      return NextResponse.json(
        { error: 'Failed to fetch invoice items' },
        { status: 500 }
      );
    }

    // Get global commission rate
    const { data: settingData } = await supabaseAdmin
      .from('settings')
      .select('value')
      .eq('key', 'commission_rate')
      .single();
    
    const commissionRate = settingData ? parseFloat(settingData.value) : 0.10;

    // Calculate commission: sum of (item_total × rate) for commissionable items ONLY
    let commissionAmount = 0;
    if (items && items.length > 0) {
      commissionAmount = items
        .filter(item => item.is_commissionable === true)
        .reduce((sum, item) => {
          const itemTotal = parseFloat(item.total_amount || '0');
          const itemCommission = itemTotal * commissionRate;
          return sum + itemCommission;
        }, 0);
      
      // Round to 2 decimal places
      commissionAmount = Math.round(commissionAmount * 100) / 100;
    }

    // Update all matching transactions with the new commission
    const updatePromises = transactions.map(tx => 
      supabaseAdmin
        .from('transactions')
        .update({ commission_amount: commissionAmount })
        .eq('id', tx.id)
    );

    const results = await Promise.all(updatePromises);
    
    // Check for errors
    const errors = results.filter(r => r.error);
    if (errors.length > 0) {
      console.error('Errors updating transactions:', errors);
      return NextResponse.json(
        { error: 'Failed to update some transactions' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      commission: commissionAmount,
      updated: transactions.length
    });

  } catch (error) {
    console.error('Recalculate invoice commission error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
