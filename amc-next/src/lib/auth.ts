import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const EFFECTIVE_JWT_SECRET =
    JWT_SECRET || (IS_PRODUCTION ? null : 'dev-only-insecure-fallback-do-not-use-in-production');

export interface JWTPayload {
    id: number;
    email: string;
    role: string;
}

export function generateToken(user: { id: number; email: string; role: string }): string {
    if (!EFFECTIVE_JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured');
    }
    return jwt.sign({ id: user.id, email: user.email, role: user.role }, EFFECTIVE_JWT_SECRET, {
        expiresIn: '24h',
    });
}

export function verifyToken(token: string): JWTPayload | null {
    if (!EFFECTIVE_JWT_SECRET) return null;
    try {
        return jwt.verify(token, EFFECTIVE_JWT_SECRET) as JWTPayload;
    } catch {
        return null;
    }
}

export function getTokenFromRequest(request: NextRequest): string | null {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    return authHeader.split(' ')[1];
}

export function authenticateRequest(request: NextRequest): JWTPayload | null {
    const token = getTokenFromRequest(request);
    if (!token) return null;
    return verifyToken(token);
}

export function requireAuth(request: NextRequest): JWTPayload {
    const user = authenticateRequest(request);
    if (!user) {
        throw new AuthError('Authentication required', 401);
    }
    return user;
}

export function requireAdmin(request: NextRequest): JWTPayload {
    const user = requireAuth(request);
    if (user.role !== 'admin' && user.role !== 'superadmin') {
        throw new AuthError('Admin access required', 403);
    }
    return user;
}

export class AuthError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
        this.name = 'AuthError';
    }
}

export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
}

export function validatePassword(password: string): string | null {
    if (!password || password.length < 12) return 'Password must be at least 12 characters';
    if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter';
    if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter';
    if (!/[0-9]/.test(password)) return 'Password must contain a number';
    return null;
}

export const PERMISSIONS = {
    BOOKINGS_VIEW: 'bookings:view',
    BOOKINGS_EDIT: 'bookings:edit',
    SERVICES_MANAGE: 'services:manage',
    STAFF_MANAGE: 'staff:manage',
    NEWS_MANAGE: 'news:manage',
    IMAGES_MANAGE: 'images:manage',
    PAYMENTS_REFUND: 'payments:refund',
    ADMIN_MANAGE: 'admin:manage',
    SETTINGS_MANAGE: 'settings:manage',
    BOOKINGS_MANAGE: 'bookings:manage',
} as const;

const ROLE_PERMISSIONS: Record<string, string[]> = {
    superadmin: ['*'],
    admin: [
        PERMISSIONS.BOOKINGS_VIEW,
        PERMISSIONS.BOOKINGS_EDIT,
        PERMISSIONS.BOOKINGS_MANAGE,
        PERMISSIONS.SERVICES_MANAGE,
        PERMISSIONS.STAFF_MANAGE,
        PERMISSIONS.NEWS_MANAGE,
        PERMISSIONS.IMAGES_MANAGE,
        PERMISSIONS.PAYMENTS_REFUND,
        PERMISSIONS.SETTINGS_MANAGE,
    ],
    staff: [PERMISSIONS.BOOKINGS_VIEW, PERMISSIONS.NEWS_MANAGE],
};

export function hasPermission(role: string, permission: string): boolean {
    const perms = ROLE_PERMISSIONS[role] || [];
    return perms.includes('*') || perms.includes(permission);
}
