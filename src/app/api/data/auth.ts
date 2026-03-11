import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

if (IS_PRODUCTION && !JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required in production');
}

/**
 * Require superadmin-level authentication for data management operations.
 * Uses the shared adminAuth module which checks both Bearer tokens and
 * cookie-based authentication. Only superadmin role is allowed.
 */
export async function requireAdminManage(request: NextRequest) {
    return requireAdminRole(request, ['superadmin']);
}
