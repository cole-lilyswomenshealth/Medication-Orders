import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    // Get current stock view
    const { data: inventory, error: inventoryError } = await supabaseAdmin
      .from('inventory_current_stock')
      .select('*')
      .order('product_name', { ascending: true });

    if (inventoryError) {
      console.error('Error fetching inventory:', inventoryError);
      return NextResponse.json(
        { success: false, error: inventoryError.message },
        { status: 500 }
      );
    }

    // Calculate stats
    const stats = {
      totalProducts: inventory?.length || 0,
      totalValue: inventory?.reduce((sum, item) => sum + (item.total_value || 0), 0) || 0,
      lowStockCount: inventory?.filter(item => item.stock_status === 'low_stock').length || 0,
      outOfStockCount: inventory?.filter(item => item.stock_status === 'out_of_stock').length || 0
    };

    return NextResponse.json({
      success: true,
      inventory: inventory || [],
      stats
    });
  } catch (error) {
    console.error('Error in inventory API:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
