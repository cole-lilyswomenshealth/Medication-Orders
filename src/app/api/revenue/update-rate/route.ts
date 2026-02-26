import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { isAdminOrNP } from '@/lib/auth-helpers';

export async function POST(request: NextRequest) {
  try {
    // Check if user has permission (admin only for changing rates)
    const hasPermission = await isAdminOrNP();
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    const { commission_rate } = await request.json();

    if (commission_rate === undefined) {
      return NextResponse.json(
        { error: 'Commission rate is required' },
        { status: 400 }
      );
    }

    // Validate rate is between 0 and 1
    if (commission_rate < 0 || commission_rate > 1) {
      return NextResponse.json(
        { error: 'Commission rate must be between 0 and 1' },
        { status: 400 }
      );
    }

    // Update the global commission rate
    const { error } = await supabaseAdmin
      .from('settings')
      .upsert({ 
        key: 'commission_rate', 
        value: commission_rate.toString(),
        updated_at: new Date().toISOString()
      });

    if (error) {
      console.error('Error updating commission rate:', error);
      return NextResponse.json(
        { error: 'Failed to update commission rate' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Commission rate updated successfully'
    });

  } catch (error) {
    console.error('Update commission rate error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
