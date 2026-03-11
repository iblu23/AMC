import { NextRequest, NextResponse } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

if (IS_PRODUCTION && !JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required in production');
}

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    findActiveAdminUserByEmailWithPassword,
    updateAdminLastLogin,
} from '@/server/repositories/user.repository';
import { loginSchema } from '../validation';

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

        const user = await findActiveAdminUserByEmailWithPassword(email);
        if (!user) {
            return error('Invalid credentials', 401);
        }

        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            return error('Invalid credentials', 401);
        }

        try {
            await updateAdminLastLogin(user.id);
        } catch {
            // non-critical
        }

        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, jwtSecret, {
            expiresIn: '24h',
        });

        const response = NextResponse.json({
            success: true,
            data: {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                },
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
    } catch (caught) {
        log.error('Login failed', {
            route: '/api/auth/login',
            error: caught,
        });
        return error('Login failed', 500);
    }
}
