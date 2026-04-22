/**
 * rbac.middleware.ts — API Route Guard Factories
 *
 * Typed, composable middleware helpers for Next.js App Router route handlers.
 * All guards enforce Deny-by-Default: DENY unless explicitly ALLOWED.
 *
 * Usage patterns:
 *
 *   // Require admin or superadmin
 *   const auth = await withAdminGuard(request);
 *   if (!auth.allowed) return auth.response;
 *   // auth.user is typed AdminJwtPayload
 *
 *   // Require superadmin exclusively
 *   const auth = await withSuperAdminGuard(request);
 *   if (!auth.allowed) return auth.response;
 *
 *   // Require a specific permission (deny-by-default, DB-aware)
 *   const auth = await withPermissionGuard(request, PERMISSIONS.USERS_DELETE);
 *   if (!auth.allowed) return auth.response;
 */
import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { adminUsers } from '@/db/schema';
import { getJwtSecret } from '@/server/security/jwtSecret';
import { verifyTokenFromRequest } from '@/server/services/authService';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE } from '@/server/utils/safeError';
import { hasPermission, isSuperAdmin, isAdmin, type Permission } from './rbac';

// ── JWT payload ───────────────────────────────────────────────────────────────

export type AdminJwtPayload = {
    id: number;
    email: string;
    role: string;
    tokenType?: 'access';
    sessionVersion?: string;
    exp?: number;
    iat?: number;
};

// ── Result discriminated union ────────────────────────────────────────────────

export type GuardAllowed = { allowed: true; user: AdminJwtPayload };
export type GuardDenied = { allowed: false; response: NextResponse };
export type GuardResult = GuardAllowed | GuardDenied;

// ── Internal helpers ──────────────────────────────────────────────────────────

function deny(status: 401 | 403 | 503, message: string): GuardDenied {
    return {
        allowed: false,
        response: NextResponse.json({ success: false, error: message }, { status }),
    };
}

const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function checkJwtSecretAvailability(): GuardDenied | null {
    const secret = getJwtSecret({
        context: 'rbac-middleware-availability-check',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });
    if (IS_PRODUCTION && !secret) {
        return deny(503, PUBLIC_SERVICE_UNAVAILABLE_MESSAGE);
    }
    return null;
}

// ── Guard: admin or superadmin ────────────────────────────────────────────────

/**
 * Require at least `admin` role (admin or superadmin).
 * Use this for all standard admin-panel operations.
 */
export async function withAdminGuard(request: NextRequest): Promise<GuardResult> {
    const serviceCheck = checkJwtSecretAvailability();
    if (serviceCheck) return serviceCheck;

    const payload = verifyTokenFromRequest(request) as AdminJwtPayload | null;
    if (!payload) return deny(401, 'Unauthorized');

    if (!isAdmin(payload.role)) return deny(403, 'Admin access required');

    return { allowed: true, user: payload };
}

// ── Guard: superadmin exclusively ────────────────────────────────────────────

/**
 * Require exactly the `superadmin` role.
 * Use this for privileged operations: user deletion, role assignment,
 * system config writes, GDPR management, and 2FA overrides.
 */
export async function withSuperAdminGuard(request: NextRequest): Promise<GuardResult> {
    const serviceCheck = checkJwtSecretAvailability();
    if (serviceCheck) return serviceCheck;

    const payload = verifyTokenFromRequest(request) as AdminJwtPayload | null;
    if (!payload) return deny(401, 'Unauthorized');

    if (!isSuperAdmin(payload.role)) return deny(403, 'Superadmin access required');

    return { allowed: true, user: payload };
}

// ── Guard: specific permission (deny-by-default, DB-aware) ────────────────────

/**
 * Require a specific permission string.
 *
 * Evaluation order (deny-by-default):
 *  1. Missing / invalid token → 401.
 *  2. Superadmin → ALLOW immediately (no DB round-trip).
 *  3. Admin role → check role-level permission set → ALLOW or DENY.
 *  4. Any other role → fetch DB permissions and check → ALLOW or DENY.
 *
 * Superadmin-only permissions (from `SUPERADMIN_ONLY_PERMISSIONS`) are
 * HARD-DENIED for admin and below — a DB grant cannot override them.
 */
export async function withPermissionGuard(
    request: NextRequest,
    permission: Permission
): Promise<GuardResult> {
    const serviceCheck = checkJwtSecretAvailability();
    if (serviceCheck) return serviceCheck;

    const payload = verifyTokenFromRequest(request) as AdminJwtPayload | null;
    if (!payload) return deny(401, 'Unauthorized');

    // Fast path — superadmin always passes
    if (isSuperAdmin(payload.role)) return { allowed: true, user: payload };

    // Fast path — admin: check role-level permissions only (no DB round-trip)
    if (payload.role === 'admin') {
        if (hasPermission('admin', [], permission)) return { allowed: true, user: payload };
        return deny(403, `Permission required: ${permission}`);
    }

    // Slow path — custom / scoped role: load DB permissions
    const [dbUser] = await db
        .select({
            id: adminUsers.id,
            isActive: adminUsers.isActive,
            permissions: adminUsers.permissions,
        })
        .from(adminUsers)
        .where(eq(adminUsers.id, payload.id))
        .limit(1);

    if (!dbUser || !dbUser.isActive) return deny(403, 'Account inactive or not found');

    const dbPermissions = Array.isArray(dbUser.permissions) ? (dbUser.permissions as string[]) : [];

    if (hasPermission(payload.role, dbPermissions, permission)) {
        return { allowed: true, user: payload };
    }

    return deny(403, `Permission required: ${permission}`);
}

// ── Convenience re-export ─────────────────────────────────────────────────────

export { PERMISSIONS, ROLES, type Permission } from './rbac';
