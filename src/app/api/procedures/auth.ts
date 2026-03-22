import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

/**
 * Require authentication for procedure management operations (create, update, delete).
 * Delegates to the shared adminAuth module which checks both Bearer tokens and
 * cookie-based authentication. Allowed roles: admin, superadmin.
 */
export async function requireProceduresManage(request: NextRequest) {
    return requireAdminRole(request);
}

export const requireServicesManage = requireProceduresManage;
