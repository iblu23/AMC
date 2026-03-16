import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';
import { getJwtSecret } from '@/server/security/jwtSecret';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE } from '@/server/utils/safeError';

export type Role = 'superadmin' | 'admin' | 'staff' | string;
export type JwtPayload = { id: number; email: string; role: Role; exp?: number };

export const PERMISSIONS = {
    BOOKINGS_VIEW: 'bookings:view',
    BOOKINGS_EDIT: 'bookings:edit',
    BOOKINGS_MANAGE: 'bookings:manage',
} as const;

const ROLE_PERMISSIONS: Record<Role, string[]> = {
    superadmin: ['*'],
    admin: [PERMISSIONS.BOOKINGS_VIEW, PERMISSIONS.BOOKINGS_EDIT, PERMISSIONS.BOOKINGS_MANAGE],
    staff: [PERMISSIONS.BOOKINGS_VIEW],
};

export function verifyToken(header?: string | null): JwtPayload | null {
    const jwtSecret = getJwtSecret({
        context: 'api-bookings-auth-verify',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });

    if (!header || !header.startsWith('Bearer ')) return null;
    const token = header.split(' ')[1];
    if (!jwtSecret) return null;
    try {
        return jwt.verify(token, jwtSecret) as JwtPayload;
    } catch {
        return null;
    }
}

export function hasPermission(role: Role, permission: string): boolean {
    const perms = ROLE_PERMISSIONS[role] || [];
    return perms.includes('*') || perms.includes(permission);
}

export async function requirePermission(request: NextRequest, permission: string) {
    const jwtSecret = getJwtSecret({
        context: 'api-bookings-auth-require-permission',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });

    if (!jwtSecret) {
        return {
            allowed: false as const,
            response: NextResponse.json(
                { success: false, error: PUBLIC_SERVICE_UNAVAILABLE_MESSAGE },
                { status: 503 }
            ),
        };
    }

    const payload = verifyToken(request.headers.get('authorization'));
    if (!payload) {
        return {
            allowed: false as const,
            response: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
        };
    }
    if (!hasPermission(payload.role, permission)) {
        return {
            allowed: false as const,
            response: NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 }),
        };
    }
    return { allowed: true as const, user: payload };
}
