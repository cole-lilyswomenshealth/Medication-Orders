import { NextResponse } from 'next/server';
import { getCurrentUserRole } from '@/lib/auth-helpers';

export async function GET() {
  try {
    const userRole = await getCurrentUserRole();
    return NextResponse.json({ role: userRole?.role ?? 'staff' });
  } catch (error) {
    console.error('Role check error:', error);
    return NextResponse.json({ role: 'staff' });
  }
}
