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
      patient_name,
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

    // Get available stock (FIFO - oldest expiration first)
    const { data: stockItems, error: stockError } = await supabaseAdmin
      .from('inventory_stock')
      .select('*')
      .eq('product_id', product_id)
      .gt('quantity_on_hand', 0)
      .order('expiration_date', { ascending: true, nullsFirst: false })
      .order('received_date', { ascending: true });

    if (stockError || !stockItems || stockItems.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No stock available' },
        { status: 400 }
      );
    }

    // Calculate total available
    const totalAvailable = stockItems.reduce((sum, item) => sum + item.quantity_on_hand, 0);
    
    if (quantity > totalAvailable) {
      return NextResponse.json(
        { success: false, error: `Only ${totalAvailable} units available` },
        { status: 400 }
      );
    }

    // Dispense from stock items (FIFO)
    let remainingToDispense = quantity;
    const transactions = [];

    for (const stockItem of stockItems) {
      if (remainingToDispense <= 0) break;

      const quantityFromThisStock = Math.min(remainingToDispense, stockItem.quantity_on_hand);
      const newQuantity = stockItem.quantity_on_hand - quantityFromThisStock;

      // Update stock quantity
      const { error: updateError } = await supabaseAdmin
        .from('inventory_stock')
        .update({ quantity_on_hand: newQuantity })
        .eq('id', stockItem.id);

      if (updateError) {
        console.error('Error updating stock:', updateError);
        continue;
      }

      // Create transaction record
      transactions.push({
        product_id,
        stock_id: stockItem.id,
        transaction_type: 'dispensed',
        quantity_change: -quantityFromThisStock,
        quantity_before: stockItem.quantity_on_hand,
        quantity_after: newQuantity,
        unit_cost: product.cost_per_unit,
        total_value: quantityFromThisStock * product.cost_per_unit,
        performed_by: userId,
        related_patient_name: patient_name,
        notes
      });

      remainingToDispense -= quantityFromThisStock;
    }

    // Insert all transactions
    if (transactions.length > 0) {
      const { error: transactionError } = await supabaseAdmin
        .from('inventory_transactions')
        .insert(transactions);

      if (transactionError) {
        console.error('Error creating transactions:', transactionError);
      }
    }

    return NextResponse.json({
      success: true,
      dispensed: quantity,
      transactions: transactions.length
    });
  } catch (error) {
    console.error('Error in dispense inventory API:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
