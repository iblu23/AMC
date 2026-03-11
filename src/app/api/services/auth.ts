import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

/**
 * Require authentication for services management operations (create, update, delete).
 * Delegates to the shared adminAuth module which checks both Bearer tokens and
 * cookie-based authentication. Allowed roles: admin, superadmin.
 */
export async function requireServicesManage(request: NextRequest) {
    return requireAdminRole(request);
}
