import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { adminUsers } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { getJwtSecret } from '@/server/security/jwtSecret';
import { sanitizeAuditDetail } from '@/server/security/auditSanitizer';
import { verifyAuthToken } from '@/server/services/authService';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE } from '@/server/utils/safeError';
import { hasPermission, isSuperAdmin, ROLES, type Permission } from '@/server/security/rbac';

export type AdminRole = 'superadmin' | 'admin';
type Role = AdminRole | 'staff' | string;
export type AdminJwtPayload = { id: number; email: string; role: Role; exp?: number; iat?: number };
export type AuthorizationFailureCode = 'AUTH_UNAUTHORIZED' | 'AUTH_FORBIDDEN';

type GuardAllowed = { allowed: true; user: AdminJwtPayload };
type GuardDenied = { allowed: false; response: NextResponse };
type AuthenticatedAdminContext = GuardAllowed & { dbPermissions: string[] };

type RequireRoleOptions = {
    failureMessage?: string;
    auditContext?: Record<string, unknown>;
};

const DEFAULT_ALLOWED_ROLES: readonly AdminRole[] = ['admin', 'superadmin'];
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const ACCESS_COOKIE_NAME = 'admin_access_token';
const LEGACY_COOKIE_NAME = 'admin_token';

function buildAuthorizationResponse(
    status: 401 | 403,
    message: string,
    code: AuthorizationFailureCode
): NextResponse {
    return NextResponse.json(
        {
            success: false,
            error: message,
            code,
        },
        { status }
    );
}

function getClientIp(request: NextRequest): string {
    const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    if (forwarded) {
        return forwarded;
    }

    const realIp = request.headers.get('x-real-ip')?.trim();
    return realIp && realIp.length > 0 ? realIp : 'unknown';
}

function getDefaultRoleFailureMessage(allowedRoles: readonly Role[]): string {
    if (allowedRoles.length === 1 && allowedRoles[0] === ROLES.SUPER_ADMIN) {
        return 'Superadmin access required';
    }

    if (allowedRoles.includes(ROLES.ADMIN) || allowedRoles.includes(ROLES.SUPER_ADMIN)) {
        return 'Admin access required';
    }

    return 'Insufficient role privileges';
}

function logAuthorizationFailure(
    request: NextRequest,
    input: {
        status: 401 | 403;
        code: AuthorizationFailureCode;
        message: string;
        requiredRoles?: readonly Role[];
        permission?: string;
        payload?: AdminJwtPayload | null;
        auditContext?: Record<string, unknown>;
    }
): void {
    const auditDetail = sanitizeAuditDetail({
        eventType: 'rbac_authorization_denied',
        method: request.method,
        path: request.nextUrl.pathname,
        statusCode: input.status,
        code: input.code,
        reason: input.message,
        requiredRoles: input.requiredRoles ? [...input.requiredRoles] : undefined,
        permission: input.permission,
        actorId: input.payload?.id,
        actorRole: input.payload?.role,
        actorEmail: input.payload?.email,
        clientIp: getClientIp(request),
        ...input.auditContext,
    });

    log.warn('api_authorization_denied', {
        route: request.nextUrl.pathname,
        method: request.method,
        requestPath: request.nextUrl.pathname,
        statusCode: input.status,
        code: input.code,
        actorId: input.payload?.id,
        actorRole: input.payload?.role,
        detail: auditDetail,
    });
}

function denyAuthorization(
    request: NextRequest,
    input: {
        status: 401 | 403;
        code: AuthorizationFailureCode;
        message: string;
        requiredRoles?: readonly Role[];
        permission?: string;
        payload?: AdminJwtPayload | null;
        auditContext?: Record<string, unknown>;
    }
): GuardDenied {
    logAuthorizationFailure(request, input);

    return {
        allowed: false,
        response: buildAuthorizationResponse(input.status, input.message, input.code),
    };
}

async function loadActiveAdminUser(userId: number) {
    const [dbUser] = await db
        .select({
            id: adminUsers.id,
            role: adminUsers.role,
            isActive: adminUsers.isActive,
            permissions: adminUsers.permissions,
        })
        .from(adminUsers)
        .where(eq(adminUsers.id, userId))
        .limit(1);

    if (!dbUser) {
        return null;
    }

    return {
        id: dbUser.id,
        role: String(dbUser.role),
        isActive: dbUser.isActive === 1,
        permissions: Array.isArray(dbUser.permissions) ? (dbUser.permissions as string[]) : [],
    };
}

async function requireAuthenticatedAdminContext(
    request: NextRequest,
    auditContext?: Record<string, unknown>
): Promise<AuthenticatedAdminContext | GuardDenied> {
    const token = getAuthToken(request);
    if (!token) {
        return denyAuthorization(request, {
            status: 401,
            code: 'AUTH_UNAUTHORIZED',
            message: 'Unauthorized',
            auditContext,
        });
    }

    const payload = verifyTokenSignature(token);
    if (!payload) {
        return denyAuthorization(request, {
            status: 401,
            code: 'AUTH_UNAUTHORIZED',
            message: 'Unauthorized',
            auditContext,
        });
    }

    const dbUser = await loadActiveAdminUser(payload.id);
    if (!dbUser || !dbUser.isActive) {
        return denyAuthorization(request, {
            status: 401,
            code: 'AUTH_UNAUTHORIZED',
            message: 'Unauthorized',
            payload,
            auditContext: {
                reasonCategory: 'inactive_or_missing_account',
                ...auditContext,
            },
        });
    }

    if (dbUser.role !== payload.role) {
        return denyAuthorization(request, {
            status: 401,
            code: 'AUTH_UNAUTHORIZED',
            message: 'Unauthorized',
            payload,
            auditContext: {
                reasonCategory: 'stale_or_tampered_role_claim',
                expectedRole: dbUser.role,
                tokenRole: payload.role,
                ...auditContext,
            },
        });
    }

    return {
        allowed: true,
        user: {
            ...payload,
            role: dbUser.role,
        },
        dbPermissions: dbUser.permissions,
    };
}

function getBearerToken(request: NextRequest): string | null {
    const authorization = request.headers.get('authorization');
    if (!authorization?.startsWith('Bearer ')) {
        return null;
    }

    const token = authorization.slice('Bearer '.length).trim();
    return token.length > 0 ? token : null;
}

function getCookieToken(request: NextRequest): string | null {
    const token =
        request.cookies.get(ACCESS_COOKIE_NAME)?.value?.trim() ??
        request.cookies.get(LEGACY_COOKIE_NAME)?.value?.trim();
    return token ? token : null;
}

function getAuthToken(request: NextRequest): string | null {
    return getBearerToken(request) ?? getCookieToken(request);
}

export function verifyAdminToken(
    token: string | null,
    allowedRoles: readonly AdminRole[] = DEFAULT_ALLOWED_ROLES
): AdminJwtPayload | null {
    if (!token) {
        return null;
    }

    try {
        const jwtSecret = getJwtSecret({
            context: 'api-admin-auth-verify',
            allowDevelopmentFallback: true,
            throwOnMissingInProduction: false,
        });

        if (!jwtSecret) {
            return null;
        }

        const payload = verifyAuthToken(token, jwtSecret) as AdminJwtPayload;
        return allowedRoles.includes(payload.role as AdminRole) ? payload : null;
    } catch {
        return null;
    }
}

/** Verify JWT signature only, without enforcing a role restriction. */
function verifyTokenSignature(token: string | null): AdminJwtPayload | null {
    if (!token) {
        return null;
    }

    try {
        const jwtSecret = getJwtSecret({
            context: 'api-admin-auth-verify-signature',
            allowDevelopmentFallback: true,
            throwOnMissingInProduction: false,
        });

        if (!jwtSecret) {
            return null;
        }

        return verifyAuthToken(token, jwtSecret) as AdminJwtPayload;
    } catch {
        return null;
    }
}

export async function requireAdminRole(
    request: NextRequest,
    allowedRoles: readonly AdminRole[] = DEFAULT_ALLOWED_ROLES
) {
    return requireRole(request, allowedRoles, {
        failureMessage: getDefaultRoleFailureMessage(allowedRoles),
    });
}

export async function requireRole(
    request: NextRequest,
    allowedRoles: Role | readonly Role[],
    options: RequireRoleOptions = {}
) {
    const jwtSecret = getJwtSecret({
        context: 'api-admin-auth-require-role',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });

    if (IS_PRODUCTION && !jwtSecret) {
        return {
            allowed: false as const,
            response: NextResponse.json(
                {
                    success: false,
                    error: PUBLIC_SERVICE_UNAVAILABLE_MESSAGE,
                },
                { status: 503 }
            ),
        };
    }

    const normalizedRoles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    const auth = await requireAuthenticatedAdminContext(request, options.auditContext);
    if (!auth.allowed) {
        return auth;
    }

    if (!normalizedRoles.includes(auth.user.role)) {
        return denyAuthorization(request, {
            status: 403,
            code: 'AUTH_FORBIDDEN',
            message: options.failureMessage ?? getDefaultRoleFailureMessage(normalizedRoles),
            requiredRoles: normalizedRoles,
            payload: auth.user,
            auditContext: options.auditContext,
        });
    }

    return { allowed: true as const, user: auth.user };
}

/**
 * Require a specific permission string OR an admin/superadmin role.
 *
 * Fast path: if the JWT carries `admin` or `superadmin`, no DB round-trip.
 * Slow path: any other role → fetch the user from DB and check `permissions[]`.
 *
 * Usage:
 *   const auth = await requirePermission(request, 'news:write');
 *   if (!auth.allowed) return auth.response;
 */
export async function requirePermission(request: NextRequest, permission: string) {
    const jwtSecret = getJwtSecret({
        context: 'api-admin-auth-require-permission',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });

    if (IS_PRODUCTION && !jwtSecret) {
        return {
            allowed: false as const,
            response: NextResponse.json(
                { success: false, error: PUBLIC_SERVICE_UNAVAILABLE_MESSAGE },
                { status: 503 }
            ),
        };
    }

    const auth = await requireAuthenticatedAdminContext(request, {
        permission,
    });
    if (!auth.allowed) {
        return auth;
    }

    // Fast path: admin / superadmin always pass.
    if (auth.user.role === 'admin' || auth.user.role === 'superadmin') {
        return { allowed: true as const, user: auth.user };
    }

    if (!auth.dbPermissions.includes(permission)) {
        return denyAuthorization(request, {
            status: 403,
            code: 'AUTH_FORBIDDEN',
            message: 'Insufficient permissions',
            permission,
            payload: auth.user,
            auditContext: {
                reasonCategory: 'missing_permission',
            },
        });
    }

    return { allowed: true as const, user: auth.user };
}

/**
 * Require the `superadmin` role exclusively.
 *
 * Use this guard for privileged operations that must be denied to every other
 * role, including `admin`:
 *  - User deletion                (users:delete)
 *  - Role assignment              (users:role_assign)
 *  - 2FA override for other users (security:2fa_manage)
 *  - System configuration writes  (system:config_write)
 *  - Exchange-rate refresh        (system:exchange_rates_manage)
 *  - GDPR request management      (gdpr:requests_manage)
 *  - Observability config writes  (observability:write)
 *
 * Returns the same discriminated-union shape as `requireAdminRole` for
 * drop-in replacement in route handlers.
 *
 * Usage:
 *   const auth = await requireSuperAdminOnly(request);
 *   if (!auth.allowed) return auth.response;
 *   // auth.user is AdminJwtPayload with role === 'superadmin'
 */
export async function requireSuperAdminOnly(request: NextRequest) {
    return requireRole(request, ROLES.SUPER_ADMIN, {
        failureMessage: 'Superadmin access required',
    });
}

/**
 * Require a specific RBAC permission (deny-by-default, hard-deny aware).
 *
 * Evaluation order:
 *  1. Superadmin → ALLOW.
 *  2. Superadmin-only permission + non-superadmin role → DENY (hard-coded ceiling).
 *  3. Admin role-level set covers permission → ALLOW.
 *  4. DB-granted permissions include permission (scoped roles) → ALLOW.
 *  5. Otherwise → DENY.
 */
export async function requireRbacPermission(request: NextRequest, permission: Permission) {
    const jwtSecret = getJwtSecret({
        context: 'api-admin-auth-require-rbac-permission',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });

    if (IS_PRODUCTION && !jwtSecret) {
        return {
            allowed: false as const,
            response: NextResponse.json(
                { success: false, error: PUBLIC_SERVICE_UNAVAILABLE_MESSAGE },
                { status: 503 }
            ),
        };
    }

    const auth = await requireAuthenticatedAdminContext(request, {
        permission,
    });
    if (!auth.allowed) {
        return auth;
    }

    // Fast path — superadmin always passes
    if (isSuperAdmin(auth.user.role)) {
        return { allowed: true as const, user: auth.user };
    }

    // Fast path — admin: role-level check (includes hard-deny for superadmin-only permissions)
    if (auth.user.role === 'admin') {
        if (hasPermission('admin', [], permission)) {
            return { allowed: true as const, user: auth.user };
        }
        return denyAuthorization(request, {
            status: 403,
            code: 'AUTH_FORBIDDEN',
            message: `Permission required: ${permission}`,
            permission,
            payload: auth.user,
            auditContext: {
                reasonCategory: 'missing_role_permission',
            },
        });
    }

    if (hasPermission(auth.user.role, auth.dbPermissions, permission)) {
        return { allowed: true as const, user: auth.user };
    }

    return denyAuthorization(request, {
        status: 403,
        code: 'AUTH_FORBIDDEN',
        message: `Permission required: ${permission}`,
        permission,
        payload: auth.user,
        auditContext: {
            reasonCategory: 'missing_db_permission',
        },
    });
}

// ── Re-export RBAC primitives for consumers that import from this module ──────
export { PERMISSIONS, ROLES, isSuperAdmin, isAdmin, hasPermission } from '@/server/security/rbac';
export type { Permission } from '@/server/security/rbac';
