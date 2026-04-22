import { NextRequest } from 'next/server';
import { requirePermission } from '../_lib/adminAuth';

/**
 * Require authentication for news management operations (create, update, delete).
 * Accepts: admin, superadmin roles OR users with the 'news:write' permission.
 */
export async function requireNewsManage(request: NextRequest) {
    return requirePermission(request, 'news:write');
}
