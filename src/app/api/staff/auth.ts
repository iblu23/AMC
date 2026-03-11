import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

/**
 * Require admin authentication for staff management operations.
 * Delegates to the shared adminAuth module which checks both Bearer tokens
 * and cookie-based authentication. Allowed roles: admin, superadmin.
 */
export async function requirePermission(request: NextRequest, _permission: string) {
    return requireAdminRole(request);
}
