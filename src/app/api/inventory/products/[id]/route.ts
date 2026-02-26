import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { auth } from '@clerk/nextjs/server';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const params = await context.params;
    const productId = params.id;
    const body = await request.json();

    const {
      name,
      description,
      category,
      unit_of_measure,
      cost_per_unit,
      reorder_point,
      reorder_quantity,
      supplier_name
    } = body;

    // Update product
    const { data: product, error } = await supabaseAdmin
      .from('inventory_products')
      .update({
        name,
        description,
        category,
        unit_of_measure,
        cost_per_unit,
        reorder_point,
        reorder_quantity,
        supplier_name
      })
      .eq('id', productId)
      .select()
      .single();

    if (error) {
      console.error('Error updating product:', error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      product
    });
  } catch (error) {
    console.error('Error in update product API:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
