import { NextRequest, NextResponse } from 'next/server';
import { getJwtSecret as resolveJwtSecret } from '@/server/security/jwtSecret';

import argon2 from '@node-rs/argon2';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    findActiveAdminUserByEmailWithPassword,
    updateAdminLastLogin,
    updateAdminUserPassword,
} from '@/server/repositories/user.repository';
import { loginSchema } from '../validation';

function getJwtSecret(): string | null {
    return resolveJwtSecret({
        context: 'domains-auth-login-handler',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
    if (hash.startsWith('$argon2id$')) {
        try {
            const isValid = await argon2.verify(hash, password);
            return isValid;
        } catch {
            return false;
        }
    }
    return bcrypt.compare(password, hash);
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

        const isValidPassword = await verifyPassword(password, user.password_hash);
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
