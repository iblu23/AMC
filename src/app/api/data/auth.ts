import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';

type Role = 'superadmin' | 'admin' | 'staff' | string;
type JwtPayload = { id: number; email: string; role: Role; exp?: number };

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
if (IS_PRODUCTION && !JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required in production');
}
const EFFECTIVE_JWT_SECRET =
    JWT_SECRET || (IS_PRODUCTION ? null : 'dev-only-insecure-fallback-do-not-use-in-production');

const PERMISSIONS = {
    ADMIN_MANAGE: 'admin:manage',
} as const;

const ROLE_PERMISSIONS: Record<Role, string[]> = {
    superadmin: ['*'],
    admin: [],
    staff: [],
};

function verifyToken(header?: string | null): JwtPayload | null {
    if (!header || !header.startsWith('Bearer ')) return null;
    const token = header.split(' ')[1];
    if (!EFFECTIVE_JWT_SECRET) return null;

    try {
        return jwt.verify(token, EFFECTIVE_JWT_SECRET) as JwtPayload;
    } catch {
        return null;
    }
}

function hasPermission(role: Role, permission: string): boolean {
    const rolePermissions = ROLE_PERMISSIONS[role] ?? [];
    return rolePermissions.includes('*') || rolePermissions.includes(permission);
}

export async function requireAdminManage(request: NextRequest) {
    const payload = verifyToken(request.headers.get('authorization'));
    if (!payload) {
        return {
            allowed: false as const,
            response: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
        };
    }

    if (!hasPermission(payload.role, PERMISSIONS.ADMIN_MANAGE)) {
        return {
            allowed: false as const,
            response: NextResponse.json(
                { success: false, error: `Forbidden: Missing permission ${PERMISSIONS.ADMIN_MANAGE}` },
                { status: 403 }
            ),
        };
    }

    return { allowed: true as const, user: payload };
}
