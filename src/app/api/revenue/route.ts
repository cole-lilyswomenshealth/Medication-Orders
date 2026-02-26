import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { isAdminOrNP } from '@/lib/auth-helpers';

export async function GET(request: NextRequest) {
  try {
    // Check if user has permission
    const hasPermission = await isAdminOrNP();
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin or NP access required' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const npFilter = searchParams.get('np') || 'all';
    const monthFilter = searchParams.get('month'); // Format: YYYY-MM

    // Build query for transactions with new sales
    let query = supabaseAdmin
      .from('transactions')
      .select('*')
      .eq('is_new_sale', true)
      .not('assigned_np', 'is', null)
      .order('transaction_date', { ascending: false });

    if (npFilter !== 'all') {
      query = query.eq('assigned_np', npFilter);
    }

    // Filter by month if provided
    if (monthFilter) {
      const [year, month] = monthFilter.split('-');
      const startDate = `${year}-${month}-01`;
      const endDate = new Date(parseInt(year), parseInt(month), 0).toISOString().split('T')[0];
      query = query.gte('transaction_date', startDate).lte('transaction_date', endDate);
    }

    const { data: transactions, error } = await query;

    if (error) {
      console.error('Error fetching revenue data:', error);
      return NextResponse.json(
        { error: 'Failed to fetch revenue data' },
        { status: 500 }
      );
    }

    // Get global commission rate
    const { data: settingData } = await supabaseAdmin
      .from('settings')
      .select('value')
      .eq('key', 'commission_rate')
      .single();
    
    const globalCommissionRate = settingData ? parseFloat(settingData.value) : 0.10;

    // Calculate stats for each NP using actual commission_amount from database
    const npNames = ['Kristi Phillips', 'Margaret Stribling'];
    const stats = await Promise.all(npNames.map(async (npName) => {
      const npTransactions = transactions?.filter(t => t.assigned_np === npName) || [];
      
      // Calculate total sales from commissionable items (not transaction amount)
      let totalSales = 0;
      for (const tx of npTransactions) {
        if (tx.invoice_id) {
          // Get commissionable items for this transaction
          const { data: items } = await supabaseAdmin
            .from('invoice_items')
            .select('total_amount, is_commissionable')
            .eq('invoice_id', tx.invoice_id)
            .eq('is_commissionable', true);
          
          if (items && items.length > 0) {
            totalSales += items.reduce((sum, item) => sum + parseFloat(item.total_amount || '0'), 0);
          }
        }
      }
      
      // Use actual commission_amount from database (already calculated with item-level logic)
      const commissionAmount = npTransactions.reduce((sum, t) => sum + parseFloat(t.commission_amount || '0'), 0);
      const paidCommission = npTransactions
        .filter(t => t.commission_paid)
        .reduce((sum, t) => sum + parseFloat(t.commission_amount || '0'), 0);
      const unpaidCommission = commissionAmount - paidCommission;

      return {
        np_name: npName,
        total_sales: totalSales,
        commission_amount: commissionAmount,
        transaction_count: npTransactions.length,
        paid_commission: paidCommission,
        unpaid_commission: unpaidCommission
      };
    }));

    // Format transactions for display using actual commission_amount from database
    const formattedTransactions = await Promise.all(transactions?.map(async (t) => {
      // Get commissionable items total for this transaction
      let commissionableSales = 0;
      let commissionableItems: string[] = [];
      if (t.invoice_id) {
        const { data: items } = await supabaseAdmin
          .from('invoice_items')
          .select('total_amount, is_commissionable, product_name')
          .eq('invoice_id', t.invoice_id)
          .eq('is_commissionable', true);
        
        if (items && items.length > 0) {
          commissionableSales = items.reduce((sum, item) => sum + parseFloat(item.total_amount || '0'), 0);
          commissionableItems = items.map(item => item.product_name || 'Unknown Item');
        }
      }

      return {
        id: t.id,
        mx_payment_id: t.mx_payment_id,
        amount: parseFloat(t.amount || '0'),
        commissionable_sales: commissionableSales,
        commissionable_items: commissionableItems,
        transaction_date: t.transaction_date,
        customer_name: t.customer_name,
        is_new_sale: t.is_new_sale,
        commission_amount: parseFloat(t.commission_amount || '0'),
        commission_paid: t.commission_paid || false,
        assigned_np: t.assigned_np
      };
    }) || []);

    return NextResponse.json({
      success: true,
      stats,
      transactions: formattedTransactions,
      commission_rate: globalCommissionRate
    });

  } catch (error) {
    console.error('Revenue API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
