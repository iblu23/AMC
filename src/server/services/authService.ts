import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextRequest } from 'next/server';
import {
    countAdminUsers,
    findActiveAdminUserByEmailWithPassword,
    findAdminUserByEmail,
    findAdminUserById,
    findAdminUserPasswordById,
    insertAdminUser,
    updateAdminLastLogin,
    updateAdminUserPassword,
} from '@/server/repositories/user.repository';
import type { ChangePasswordInput, LoginInput, RegisterInput } from '@/server/validators/auth';

export type JwtPayload = {
    id: number;
    email: string;
    role: string;
    iat?: number;
    exp?: number;
};

export class AuthDomainError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = 'AuthDomainError';
        this.statusCode = statusCode;
    }
}

export function getJwtSecret(): string | null {
    const secret = process.env.JWT_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV !== 'production') {
        return 'dev-only-insecure-fallback-do-not-use-in-production';
    }
    return null;
}

export function verifyAuthToken(token: string, jwtSecret: string): JwtPayload {
    try {
        return jwt.verify(token, jwtSecret) as JwtPayload;
    } catch {
        throw new AuthDomainError('Invalid or expired token', 401);
    }
}

export function verifyTokenFromRequest(request: NextRequest): JwtPayload | null {
    const header = request.headers.get('authorization');
    if (!header || !header.startsWith('Bearer ')) return null;

    const token = header.split(' ')[1];
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) return null;

    try {
        return jwt.verify(token, jwtSecret) as JwtPayload;
    } catch {
        return null;
    }
}

export function signAuthToken(
    payload: { id: number; email: string; role: string },
    jwtSecret: string
) {
    return jwt.sign(payload, jwtSecret, { expiresIn: '24h' });
}

export function validatePasswordStrength(password: string): string | null {
    if (!password || password.length < 12) return 'Password must be at least 12 characters';
    if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter';
    if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter';
    if (!/[0-9]/.test(password)) return 'Password must contain a number';
    return null;
}

export async function loginInService(input: LoginInput, jwtSecret: string) {
    const user = await findActiveAdminUserByEmailWithPassword(input.email);
    if (!user) {
        throw new AuthDomainError('Invalid credentials', 401);
    }

    const isValidPassword = await bcrypt.compare(input.password, user.password_hash);
    if (!isValidPassword) {
        throw new AuthDomainError('Invalid credentials', 401);
    }

    try {
        await updateAdminLastLogin(user.id);
    } catch {
        // non-critical
    }

    const token = signAuthToken({ id: user.id, email: user.email, role: user.role }, jwtSecret);

    return {
        token,
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
        },
    };
}

export async function registerInService(
    input: RegisterInput,
    jwtSecret: string,
    authToken?: string
) {
    const passwordError = validatePasswordStrength(input.password);
    if (passwordError) {
        throw new AuthDomainError(passwordError, 400);
    }

    const safeRole = input.role ?? 'staff';
    const adminCount = await countAdminUsers();

    if (adminCount > 0) {
        if (!authToken) {
            throw new AuthDomainError('Registration requires admin authentication', 403);
        }
        const decoded = verifyAuthToken(authToken, jwtSecret);
        if (decoded.role !== 'admin' && decoded.role !== 'superadmin') {
            throw new AuthDomainError('Only admins can register new users', 403);
        }
    }

    const existingUser = await findAdminUserByEmail(input.email);
    if (existingUser) {
        throw new AuthDomainError('Email already registered', 400);
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const newUser = await insertAdminUser({
        email: input.email,
        passwordHash,
        name: input.name,
        role: safeRole,
    });

    const token = signAuthToken(
        { id: newUser.id, email: newUser.email, role: newUser.role },
        jwtSecret
    );

    return {
        token,
        user: newUser,
    };
}

export async function getCurrentUserInService(token: string, jwtSecret: string) {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findAdminUserById(decoded.id);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }
    return user;
}

export async function changePasswordInService(
    token: string,
    input: ChangePasswordInput,
    jwtSecret: string
) {
    const decoded = verifyAuthToken(token, jwtSecret);

    if (!input.currentPassword || !input.newPassword) {
        throw new AuthDomainError('Current and new password are required', 400);
    }

    const passwordError = validatePasswordStrength(input.newPassword);
    if (passwordError) {
        throw new AuthDomainError(passwordError, 400);
    }

    const user = await findAdminUserPasswordById(decoded.id);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }

    const isValidCurrentPassword = await bcrypt.compare(input.currentPassword, user.password_hash);
    if (!isValidCurrentPassword) {
        throw new AuthDomainError('Current password is incorrect', 401);
    }

    const newHash = await bcrypt.hash(input.newPassword, 12);
    await updateAdminUserPassword(user.id, newHash);

    return { message: 'Password updated successfully' };
}
