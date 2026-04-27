import { NextRequest } from 'next/server';
import { requirePermission } from '@/app/api/_lib/adminAuth';

/**
 * Require authentication for procedure management operations (create, update, delete).
 * Accepts: admin, superadmin roles OR users with the 'procedures:write' permission.
 */
export async function requireProceduresManage(request: NextRequest) {
    const proceduresPermissionCheck = await requirePermission(request, 'procedures:write');
    if (proceduresPermissionCheck.allowed) {
        return proceduresPermissionCheck;
    }

    // Backward compatibility: older admin roles may still carry `services:write`
    // until permissions are fully migrated to `procedures:write`.
    return requirePermission(request, 'services:write');
}

export const requireServicesManage = requireProceduresManage;
