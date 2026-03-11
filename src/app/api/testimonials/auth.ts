import { NextRequest } from 'next/server';
import { requireAdminRole, verifyAdminToken } from '../_lib/adminAuth';
import type { AdminJwtPayload } from '../_lib/adminAuth';

/**
 * Require admin authentication for testimonials management.
 * Delegates to the shared adminAuth module which checks both Bearer tokens
 * and cookie-based authentication. Allowed roles: admin, superadmin.
 */
export async function requireAdmin(request: NextRequest) {
    return requireAdminRole(request);
}

/**
 * Optional authentication — returns user payload if a valid token is present,
 * or null if no token / invalid token. Does not block the request.
 */
export function optionalAuth(request: NextRequest): AdminJwtPayload | null {
    // Check Bearer header first
    const authorization = request.headers.get('authorization');
    if (authorization?.startsWith('Bearer ')) {
        const token = authorization.slice('Bearer '.length).trim();
        if (token) {
            return verifyAdminToken(token);
        }
    }

    // Fall back to cookie
    const cookieToken = request.cookies.get('admin_token')?.value?.trim();
    if (cookieToken) {
        return verifyAdminToken(cookieToken);
    }

    return null;
}
