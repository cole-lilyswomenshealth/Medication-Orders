import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { transaction_id, assigned_np, is_new_sale } = await request.json();

    if (!transaction_id) {
      return NextResponse.json(
        { error: 'Transaction ID is required' },
        { status: 400 }
      );
    }

    // Calculate commission if it's a new sale
    const updateData: {
      assigned_np: string | null;
      is_new_sale: boolean;
      updated_at: string;
      commission_amount?: number | null;
    } = {
      assigned_np: assigned_np || null,
      is_new_sale: is_new_sale || false,
      updated_at: new Date().toISOString()
    };

    // If it's a new sale and has an NP assigned, calculate commission based on invoice items
    if (is_new_sale && assigned_np) {
      // Get the transaction with its invoice
      const { data: transaction } = await supabaseAdmin
        .from('transactions')
        .select('invoice_id, mx_invoice_number')
        .eq('id', transaction_id)
        .single();

      let commissionAmount = 0;

      if (transaction?.invoice_id) {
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

      updateData.commission_amount = commissionAmount;
    } else {
      updateData.commission_amount = null;
    }

    const { data, error } = await supabaseAdmin
      .from('transactions')
      .update(updateData)
      .eq('id', transaction_id)
      .select()
      .single();

    if (error) {
      console.error('Error updating transaction:', error);
      return NextResponse.json(
        { error: 'Failed to update transaction' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data
    });

  } catch (error) {
    console.error('Assign transaction error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
