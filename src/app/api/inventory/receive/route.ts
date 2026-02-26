import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { auth } from '@clerk/nextjs/server';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      product_id,
      quantity,
      lot_number,
      expiration_date,
      received_date,
      location,
      notes
    } = body;

    // Validate required fields
    if (!product_id || !quantity || quantity <= 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid input' },
        { status: 400 }
      );
    }

    // Get product details
    const { data: product, error: productError } = await supabaseAdmin
      .from('inventory_products')
      .select('*')
      .eq('id', product_id)
      .single();

    if (productError || !product) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    // Insert into inventory_stock
    const { data: stock, error: stockError } = await supabaseAdmin
      .from('inventory_stock')
      .insert({
        product_id,
        quantity_on_hand: quantity,
        lot_number,
        expiration_date,
        received_date,
        location: location || 'Main Storage'
      })
      .select()
      .single();

    if (stockError) {
      console.error('Error creating stock:', stockError);
      return NextResponse.json(
        { success: false, error: stockError.message },
        { status: 500 }
      );
    }

    // Create transaction record
    const { error: transactionError } = await supabaseAdmin
      .from('inventory_transactions')
      .insert({
        product_id,
        stock_id: stock.id,
        transaction_type: 'received',
        quantity_change: quantity,
        quantity_before: 0,
        quantity_after: quantity,
        unit_cost: product.cost_per_unit,
        total_value: quantity * product.cost_per_unit,
        performed_by: userId,
        notes
      });

    if (transactionError) {
      console.error('Error creating transaction:', transactionError);
    }

    return NextResponse.json({
      success: true,
      stock
    });
  } catch (error) {
    console.error('Error in receive inventory API:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
