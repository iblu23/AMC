import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

type JwtPayload = {
    id: number;
    email: string;
    role: string;
    iat?: number;
    exp?: number;
};

type AdminUserMeRow = {
    id: number;
    email: string;
    name: string;
    role: string;
    last_login: string | null;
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

export async function GET(request: NextRequest) {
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
        const { rows } = await query<AdminUserMeRow>(
            'SELECT id, email, name, role, last_login FROM admin_users WHERE id = $1',
            [decoded.id]
        );

        const user = rows[0];
        if (!user) {
            return error('User not found', 404);
        }

        return success(user);
    } catch (e) {
        console.error('Auth me error:', e);
        return error('Failed to fetch user', 500);
    }
}
