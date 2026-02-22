import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { error } from '@/lib/db';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import {
    countAdminUsers,
    findAdminUserByEmail,
    insertAdminUser,
} from '@/server/repositories/user.repository';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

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
    if (process.env.NODE_ENV !== 'production')
        return 'dev-only-insecure-fallback-do-not-use-in-production';
    return null;
}

function getBearerToken(request: NextRequest): string | null {
    const auth = request.headers.get('authorization');
    if (!auth) return null;
    const [scheme, token] = auth.split(' ');
    if (scheme !== 'Bearer' || !token) return null;
    return token;
}

function getAuthToken(request: NextRequest): string | null {
    return getBearerToken(request) ?? request.cookies.get('admin_token')?.value ?? null;
}

function validatePassword(password: string): string | null {
    if (!password || password.length < 12) return 'Password must be at least 12 characters';
    if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter';
    if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter';
    if (!/[0-9]/.test(password)) return 'Password must contain a number';
    return null;
}

export async function POST(request: NextRequest) {
    const clientIp = getClientIp(request);
    const rateLimitKey = `auth-register:${clientIp}`;
    const rateLimit = checkRateLimit({ key: rateLimitKey, limit: 5, windowMs: 60_000 });

    if (!rateLimit.allowed) {
        return Response.json(
            {
                success: false,
                error: 'Too many registration attempts. Please try again later.',
            },
            {
                status: 429,
                headers: {
                    'Retry-After': String(rateLimit.retryAfterSeconds),
                },
            }
        );
    }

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

        const adminCount = await countAdminUsers();

        if (adminCount > 0) {
            const authToken = getAuthToken(request);
            if (!authToken) {
                return error('Registration requires admin authentication', 403);
            }
            let decoded: JwtPayload;
            try {
                decoded = jwt.verify(authToken, jwtSecret) as JwtPayload;
            } catch {
                return error('Invalid or expired token', 401);
            }

            if (decoded.role !== 'admin' && decoded.role !== 'superadmin') {
                return error('Only admins can register new users', 403);
            }
        }

        const existingUser = await findAdminUserByEmail(email);
        if (existingUser) {
            return error('Email already registered', 400);
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const newUser = await insertAdminUser({
            email,
            passwordHash,
            name,
            role: safeRole,
        });
        const token = jwt.sign(
            { id: newUser.id, email: newUser.email, role: newUser.role },
            jwtSecret,
            { expiresIn: '24h' }
        );

        const response = NextResponse.json({
            success: true,
            data: {
                token,
                user: newUser,
            },
        });

        response.cookies.set('admin_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24,
        });

        return response;
    } catch (e) {
        log.error('Auth register error', {
            route: '/api/auth/register',
            error: e,
        });
        return error('Registration failed', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
