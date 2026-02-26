import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { isAdminOrNP } from '@/lib/auth-helpers';

export async function POST(request: NextRequest) {
  try {
    // Check if user has permission
    const hasPermission = await isAdminOrNP();
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    const { start_date } = await request.json();

    if (!start_date) {
      return NextResponse.json(
        { error: 'Start date is required' },
        { status: 400 }
      );
    }

    // Get global commission rate
    const { data: settingData } = await supabaseAdmin
      .from('settings')
      .select('value')
      .eq('key', 'commission_rate')
      .single();
    
    const commissionRate = settingData ? parseFloat(settingData.value) : 0.10;

    // Get all transactions from start_date onwards where is_new_sale=true and assigned_np is not null
    const { data: transactions, error: txError } = await supabaseAdmin
      .from('transactions')
      .select('id, invoice_id')
      .eq('is_new_sale', true)
      .not('assigned_np', 'is', null)
      .gte('transaction_date', start_date);

    if (txError) {
      console.error('Error fetching transactions:', txError);
      return NextResponse.json(
        { error: 'Failed to fetch transactions' },
        { status: 500 }
      );
    }

    if (!transactions || transactions.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No transactions to recalculate',
        updated: 0
      });
    }

    let updatedCount = 0;

    // Recalculate commission for each transaction
    for (const tx of transactions) {
      if (!tx.invoice_id) continue;

      // Get commissionable items for this transaction
      const { data: items } = await supabaseAdmin
        .from('invoice_items')
        .select('total_amount, is_commissionable')
        .eq('invoice_id', tx.invoice_id);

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

      // Update the transaction
      const { error: updateError } = await supabaseAdmin
        .from('transactions')
        .update({ commission_amount: commissionAmount })
        .eq('id', tx.id);

      if (!updateError) {
        updatedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Recalculated ${updatedCount} transactions`,
      updated: updatedCount,
      commission_rate: commissionRate
    });

  } catch (error) {
    console.error('Recalculate all error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
