import { NextRequest } from 'next/server';
import { requirePermission } from '../_lib/adminAuth';

/**
 * Require authentication for services management operations (create, update, delete).
 * Accepts: admin, superadmin roles OR users with the 'services:write' permission.
 */
export async function requireServicesManage(request: NextRequest) {
    return requirePermission(request, 'services:write');
}
