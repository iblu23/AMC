import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

type AdminUserInsertRow = {
    id: number;
    email: string;
    name: string;
    role: string;
};

type JwtPayload = {
    id: number;
    email: string;
    role: string;
    iat?: number;
    exp?: number;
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
        const name =
            typeof body === 'object' && body !== null && 'name' in body
                ? String((body as Record<string, unknown>).name ?? '')
                : '';
        const roleRaw =
            typeof body === 'object' && body !== null && 'role' in body
                ? String((body as Record<string, unknown>).role ?? 'admin')
                : 'admin';

        if (!email || !password || !name) {
            return error('Email, password, and name are required', 400);
        }

        const passwordError = validatePassword(password);
        if (passwordError) {
            return error(passwordError, 400);
        }

        const allowedRoles = new Set(['admin', 'staff']);
        const safeRole = allowedRoles.has(roleRaw) ? roleRaw : 'staff';

        const { rows: countRows } = await query<{ count: string }>('SELECT COUNT(*) as count FROM admin_users');
        const adminCount = Number.parseInt(countRows[0]?.count ?? '0', 10);

        if (adminCount > 0) {
            const bearer = getBearerToken(request);
            if (!bearer) {
                return error('Registration requires admin authentication', 403);
            }
            let decoded: JwtPayload;
            try {
                decoded = jwt.verify(bearer, jwtSecret) as JwtPayload;
            } catch {
                return error('Invalid or expired token', 401);
            }

            if (decoded.role !== 'admin' && decoded.role !== 'superadmin') {
                return error('Only admins can register new users', 403);
            }
        }

        const { rows: existingRows } = await query<{ id: number }>('SELECT id FROM admin_users WHERE email = $1', [email]);
        if (existingRows[0]) {
            return error('Email already registered', 400);
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const { rows: insertRows } = await query<AdminUserInsertRow>(
            'INSERT INTO admin_users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
            [email, passwordHash, name, safeRole]
        );

        const newUser = insertRows[0];
        const token = jwt.sign(
            { id: newUser.id, email: newUser.email, role: newUser.role },
            jwtSecret,
            { expiresIn: '24h' }
        );

        return Response.json({
            success: true,
            data: {
                token,
                user: newUser,
            },
        });
    } catch (e) {
        console.error('Auth register error:', e);
        return error('Registration failed', 500);
    }
}
