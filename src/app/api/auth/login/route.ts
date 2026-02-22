import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

type AdminUserRow = {
    id: number;
    email: string;
    password_hash: string;
    name: string;
    role: string;
};

function getJwtSecret(): string | null {
    const secret = process.env.JWT_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV !== 'production') return 'dev-only-insecure-fallback-do-not-use-in-production';
    return null;
}

export async function POST(request: NextRequest) {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
        return error('Server configuration error: JWT_SECRET not set', 500);
    }

    try {
        const body = (await request.json()) as unknown;
        const email =
            typeof body === 'object' && body !== null && 'email' in body
                ? String((body as Record<string, unknown>).email ?? '')
                : '';
        const password =
            typeof body === 'object' && body !== null && 'password' in body
                ? String((body as Record<string, unknown>).password ?? '')
                : '';

        if (!email || !password) {
            return error('Email and password are required', 400);
        }

        const { rows } = await query<AdminUserRow>(
            'SELECT id, email, password_hash, name, role FROM admin_users WHERE email = $1 AND is_active = 1',
            [email]
        );

        const user = rows[0];
        if (!user) {
            return error('Invalid credentials', 401);
        }

        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            return error('Invalid credentials', 401);
        }

        try {
            await query('UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
        } catch {
            // non-critical
        }

        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, jwtSecret, {
            expiresIn: '24h',
        });

        return success({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
            },
        });
    } catch (e) {
        console.error('Auth login error:', e);
        return error('Login failed', 500);
    }
}
