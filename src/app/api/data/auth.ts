import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

/**
 * Require superadmin-level authentication for data management operations.
 * Uses the shared adminAuth module which checks both Bearer tokens and
 * cookie-based authentication. Only superadmin role is allowed.
 */
export async function requireAdminManage(request: NextRequest) {
    return requireAdminRole(request, ['superadmin']);
}
