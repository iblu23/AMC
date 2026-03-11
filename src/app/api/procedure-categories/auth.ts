import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

/**
 * Require admin authentication for procedure category management.
 * Delegates to the shared adminAuth module which checks both Bearer tokens
 * and cookie-based authentication. Allowed roles: admin, superadmin.
 */
export async function requireAdmin(request: NextRequest) {
    return requireAdminRole(request);
}
