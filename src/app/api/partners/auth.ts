import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

/**
 * Require admin authentication for partners management.
 * Delegates to the shared adminAuth module. Allowed roles: admin, superadmin.
 */
export async function requireAdmin(request: NextRequest) {
    return requireAdminRole(request);
}
