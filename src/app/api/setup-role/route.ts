import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { clerk_user_id, email } = await request.json();

    if (!clerk_user_id || !email) {
      return NextResponse.json(
        { error: 'Missing clerk_user_id or email' },
        { status: 400 }
      );
    }

    // Update the user role with the real Clerk ID
    const { data, error } = await supabaseAdmin
      .from('user_roles')
      .update({ clerk_user_id })
      .eq('email', email)
      .select()
      .single();

    if (error) {
      console.error('Error updating user role:', error);
      return NextResponse.json(
        { error: 'Failed to update role' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Role updated for ${email}`,
      data
    });

  } catch (error) {
    console.error('Setup role error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
