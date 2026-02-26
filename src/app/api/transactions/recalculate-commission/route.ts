import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { transaction_id } = await request.json();

    if (!transaction_id) {
      return NextResponse.json(
        { error: 'Transaction ID is required' },
        { status: 400 }
      );
    }

    // Get the transaction
    const { data: transaction } = await supabaseAdmin
      .from('transactions')
      .select('invoice_id, assigned_np, is_new_sale')
      .eq('id', transaction_id)
      .single();

    if (!transaction || !transaction.is_new_sale || !transaction.assigned_np) {
      // No commission to calculate
      return NextResponse.json({ success: true, commission: 0 });
    }

    let commissionAmount = 0;

    if (transaction.invoice_id) {
      // Get global commission rate
      const { data: settingData } = await supabaseAdmin
        .from('settings')
        .select('value')
        .eq('key', 'commission_rate')
        .single();
      
      const commissionRate = settingData ? parseFloat(settingData.value) : 0.10;

      // Get commissionable items from the invoice
      const { data: items } = await supabaseAdmin
        .from('invoice_items')
        .select('total_amount, is_commissionable')
        .eq('invoice_id', transaction.invoice_id);

      if (items && items.length > 0) {
        // Calculate commission: sum of (item_total × rate) for commissionable items ONLY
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
    }

    // Update the transaction with new commission
    const { error } = await supabaseAdmin
      .from('transactions')
      .update({ commission_amount: commissionAmount })
      .eq('id', transaction_id);

    if (error) {
      console.error('Error updating commission:', error);
      return NextResponse.json(
        { error: 'Failed to update commission' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      commission: commissionAmount
    });

  } catch (error) {
    console.error('Recalculate commission error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
