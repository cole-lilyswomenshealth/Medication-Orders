import { auth } from '@clerk/nextjs/server';
import { supabaseAdmin } from './supabase';

export type UserRole = 'admin' | 'np' | 'staff';

export interface UserRoleData {
  id: string;
  clerk_user_id: string;
  email: string;
  role: UserRole;
  full_name: string | null;
}

export async function getCurrentUserRole(): Promise<UserRoleData | null> {
  const { userId } = await auth();
  
  if (!userId) {
    return null;
  }

  // Check if user exists in user_roles table
  const { data: userRole, error } = await supabaseAdmin
    .from('user_roles')
    .select('*')
    .eq('clerk_user_id', userId)
    .single();

  if (error || !userRole) {
    // User not in roles table, default to staff
    return null;
  }

  return userRole as UserRoleData;
}

export async function hasRole(allowedRoles: UserRole[]): Promise<boolean> {
  const userRole = await getCurrentUserRole();
  
  if (!userRole) {
    return false;
  }

  return allowedRoles.includes(userRole.role);
}

export async function isAdminOrNP(): Promise<boolean> {
  return hasRole(['admin', 'np']);
}

export async function isAdmin(): Promise<boolean> {
  return hasRole(['admin']);
}
