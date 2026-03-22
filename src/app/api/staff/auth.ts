import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

export const PERMISSIONS = {
    STAFF_MANAGE: 'staff:manage',
} as const;

/**
 * Require admin authentication for staff management operations.
 * Delegates to the shared adminAuth module which checks both Bearer tokens
 * and cookie-based authentication. Allowed roles: admin, superadmin.
 */
export async function requirePermission(request: NextRequest, _permission: string) {
    return requireAdminRole(request);
}
