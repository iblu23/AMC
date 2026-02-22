import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query, success, error } from '@/lib/db';
import { loginSchema } from '../validation';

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
    if (process.env.NODE_ENV !== 'production')
        return 'dev-only-insecure-fallback-do-not-use-in-production';
    return null;
}

export async function loginHandler(request: NextRequest) {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
        return error('Server configuration error: JWT_SECRET not set', 500);
    }

    try {
        const body = await request.json();
        const parsed = loginSchema.safeParse(body);
        if (!parsed.success) {
            return error('Email and password are required', 400);
        }

        const { email, password } = parsed.data;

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
            await query('UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [
                user.id,
            ]);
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
    } catch {
        return error('Login failed', 500);
    }
}
