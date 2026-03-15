import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

export const PERMISSIONS = {
    PAYMENTS_REFUND: 'payments:refund',
    PAYMENTS_CREATE_INTENT: 'payments:create-intent',
} as const;

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

if (IS_PRODUCTION && !JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required in production');
}

/**
 * Require admin authentication for payment operations.
 * Delegates to the shared adminAuth module which checks both Bearer tokens
 * and cookie-based authentication. Allowed roles: admin, superadmin.
 */
export async function requirePermission(request: NextRequest, _permission: string) {
    return requireAdminRole(request);
}
