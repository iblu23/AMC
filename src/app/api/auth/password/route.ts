import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query, success, error } from '@/lib/db';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

type JwtPayload = {
    id: number;
    email: string;
    role: string;
    iat?: number;
    exp?: number;
};

type AdminUserRow = {
    id: number;
    password_hash: string;
};

function getJwtSecret(): string | null {
    const secret = process.env.JWT_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV !== 'production') return 'dev-only-insecure-fallback-do-not-use-in-production';
    return null;
}

function getBearerToken(request: NextRequest): string | null {
    const auth = request.headers.get('authorization');
    if (!auth) return null;
    const [scheme, token] = auth.split(' ');
    if (scheme !== 'Bearer' || !token) return null;
    return token;
}

function validatePassword(password: string): string | null {
    if (!password || password.length < 12) return 'Password must be at least 12 characters';
    if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter';
    if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter';
    if (!/[0-9]/.test(password)) return 'Password must contain a number';
    return null;
}

export async function PUT(request: NextRequest) {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
        return error('Server configuration error: JWT_SECRET not set', 500);
    }

    const token = getBearerToken(request);
    if (!token) {
        return error('No token provided', 401);
    }

    let decoded: JwtPayload;
    try {
        decoded = jwt.verify(token, jwtSecret) as JwtPayload;
    } catch {
        return error('Invalid or expired token', 401);
    }

    try {
        const body = (await request.json()) as {
            current_password?: string;
            currentPassword?: string;
            new_password?: string;
            newPassword?: string;
        };

        const currentPassword = body.current_password ?? body.currentPassword ?? '';
        const newPassword = body.new_password ?? body.newPassword ?? '';

        if (!currentPassword || !newPassword) {
            return error('Current and new password are required', 400);
        }

        const passwordError = validatePassword(newPassword);
        if (passwordError) {
            return error(passwordError, 400);
        }

        const { rows } = await query<AdminUserRow>(
            'SELECT id, password_hash FROM admin_users WHERE id = $1',
            [decoded.id]
        );

        const user = rows[0];
        if (!user) {
            return error('User not found', 404);
        }

        const isValid = await bcrypt.compare(currentPassword, user.password_hash);
        if (!isValid) {
            return error('Current password is incorrect', 401);
        }

        const newHash = await bcrypt.hash(newPassword, 12);
        await query('UPDATE admin_users SET password_hash = $1 WHERE id = $2', [newHash, user.id]);

        return success({ message: 'Password updated successfully' });
    } catch (e) {
        console.error('Auth password change error:', e);
        return error('Failed to change password', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
