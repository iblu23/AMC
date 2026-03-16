import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';
import { getJwtSecret } from '@/server/security/jwtSecret';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE } from '@/server/utils/safeError';

export type AdminRole = 'superadmin' | 'admin';
type Role = AdminRole | 'staff' | string;
export type AdminJwtPayload = { id: number; email: string; role: Role; exp?: number; iat?: number };

const DEFAULT_ALLOWED_ROLES: readonly AdminRole[] = ['admin', 'superadmin'];
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function getBearerToken(request: NextRequest): string | null {
    const authorization = request.headers.get('authorization');
    if (!authorization?.startsWith('Bearer ')) {
        return null;
    }

    const token = authorization.slice('Bearer '.length).trim();
    return token.length > 0 ? token : null;
}

function getCookieToken(request: NextRequest): string | null {
    const token = request.cookies.get('admin_token')?.value?.trim();
    return token ? token : null;
}

function getAuthToken(request: NextRequest): string | null {
    return getBearerToken(request) ?? getCookieToken(request);
}

export function verifyAdminToken(
    token: string | null,
    allowedRoles: readonly AdminRole[] = DEFAULT_ALLOWED_ROLES
): AdminJwtPayload | null {
    const jwtSecret = getJwtSecret({
        context: 'api-admin-auth-verify',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });

    if (!token || !jwtSecret) {
        return null;
    }

    try {
        const payload = jwt.verify(token, jwtSecret) as AdminJwtPayload;
        return allowedRoles.includes(payload.role as AdminRole) ? payload : null;
    } catch {
        return null;
    }
}

export async function requireAdminRole(
    request: NextRequest,
    allowedRoles: readonly AdminRole[] = DEFAULT_ALLOWED_ROLES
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

    const token = getAuthToken(request);
    if (!token) {
        return {
            allowed: false as const,
            response: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
        };
    }

    const payload = verifyAdminToken(token, allowedRoles);
    if (!payload) {
        return {
            allowed: false as const,
            response: NextResponse.json(
                { success: false, error: 'Admin access required' },
                { status: 403 }
            ),
        };
    }

    return { allowed: true as const, user: payload };
}
