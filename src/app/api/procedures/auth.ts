import { NextRequest } from 'next/server';
import { requirePermission } from '@/app/api/_lib/adminAuth';

/**
 * Require authentication for procedure management operations (create, update, delete).
 * Accepts: admin, superadmin roles OR users with the 'procedures:write' permission.
 */
export async function requireProceduresManage(request: NextRequest) {
    return requirePermission(request, 'procedures:write');
}

export const requireServicesManage = requireProceduresManage;
