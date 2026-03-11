import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

if (IS_PRODUCTION && !JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required in production');
}

/**
 * Require authentication for procedure management operations (create, update, delete).
 * Delegates to the shared adminAuth module which checks both Bearer tokens and
 * cookie-based authentication. Allowed roles: admin, superadmin.
 */
export async function requireProceduresManage(request: NextRequest) {
    return requireAdminRole(request);
}

export const requireServicesManage = requireProceduresManage;
