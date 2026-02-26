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
      sku,
      name,
      description,
      category,
      unit_of_measure,
      cost_per_unit,
      reorder_point,
      reorder_quantity,
      supplier_name,
      requires_expiration_tracking
    } = body;

    // Validate required fields
    if (!sku || !name || !category || !unit_of_measure || cost_per_unit === undefined) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check if SKU already exists
    const { data: existing } = await supabaseAdmin
      .from('inventory_products')
      .select('id')
      .eq('sku', sku)
      .single();

    if (existing) {
      return NextResponse.json(
        { success: false, error: 'SKU already exists' },
        { status: 400 }
      );
    }

    // Insert product
    const { data: product, error } = await supabaseAdmin
      .from('inventory_products')
      .insert({
        sku,
        name,
        description,
        category,
        unit_of_measure,
        cost_per_unit,
        reorder_point: reorder_point || 0,
        reorder_quantity: reorder_quantity || 0,
        supplier_name,
        requires_expiration_tracking: requires_expiration_tracking || false,
        is_active: true
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating product:', error);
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
    console.error('Error in add product API:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
