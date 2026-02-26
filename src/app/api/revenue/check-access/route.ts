import { NextResponse } from 'next/server';
import { isAdminOrNP } from '@/lib/auth-helpers';

export async function GET() {
  try {
    const hasAccess = await isAdminOrNP();
    
    return NextResponse.json({
      hasAccess
    });
  } catch (error) {
    console.error('Access check error:', error);
    return NextResponse.json({ hasAccess: false });
  }
}
