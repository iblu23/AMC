import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';
import { getJwtSecret } from '@/server/security/jwtSecret';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE } from '@/server/utils/safeError';

type Role = 'superadmin' | 'admin' | 'staff' | string;
type JwtPayload = { id: number; email: string; role: Role; exp?: number };

const PERMISSIONS = {
    SETTINGS_MANAGE: 'settings:manage',
} as const;

const ROLE_PERMISSIONS: Record<Role, string[]> = {
    superadmin: ['*'],
    admin: [PERMISSIONS.SETTINGS_MANAGE],
    staff: [],
};

function verifyToken(header?: string | null): JwtPayload | null {
    const jwtSecret = getJwtSecret({
        context: 'api-ai-auth-verify',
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

function hasPermission(role: Role, permission: string): boolean {
    const perms = ROLE_PERMISSIONS[role] || [];
    return perms.includes('*') || perms.includes(permission);
}

export async function requireSettingsAdmin(request: NextRequest) {
    const jwtSecret = getJwtSecret({
        context: 'api-ai-auth-require-settings-admin',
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

    if (!hasPermission(payload.role, PERMISSIONS.SETTINGS_MANAGE)) {
        return {
            allowed: false as const,
            response: NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 }),
        };
    }

    return { allowed: true as const, user: payload };
}
