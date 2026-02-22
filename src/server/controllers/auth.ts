import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { log } from '@/lib/logger';
import {
    AuthDomainError,
    changePasswordInService,
    getCurrentUserInService,
    getJwtSecret,
    loginInService,
    registerInService,
} from '@/server/services/authService';
import {
    changePasswordInputSchema,
    loginInputSchema,
    registerInputSchema,
} from '@/server/validators/auth';

function getBearerToken(request: Request): string | null {
    const auth = request.headers.get('authorization');
    if (!auth) return null;
    const [scheme, token] = auth.split(' ');
    if (scheme !== 'Bearer' || !token) return null;
    return token;
}

function getCookieToken(request: Request): string | null {
    const cookieHeader = request.headers.get('cookie') ?? '';
    const cookies = cookieHeader
        .split(';')
        .map((item) => item.trim())
        .filter(Boolean);

    for (const cookie of cookies) {
        const [name, ...valueParts] = cookie.split('=');
        if (name === 'admin_token') {
            return decodeURIComponent(valueParts.join('='));
        }
    }

    return null;
}

function getAuthToken(request: Request): string | null {
    return getBearerToken(request) ?? getCookieToken(request);
}

function withAuthCookie(response: NextResponse, token: string): NextResponse {
    response.cookies.set('admin_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24,
    });
    return response;
}

function handleControllerError(
    error: unknown,
    route: string,
    fallbackMessage: string
): NextResponse {
    if (error instanceof ZodError) {
        return NextResponse.json(
            {
                success: false,
                error: 'Invalid payload',
            },
            { status: 400 }
        );
    }

    if (error instanceof AuthDomainError) {
        return NextResponse.json(
            {
                success: false,
                error: error.message,
            },
            { status: error.statusCode }
        );
    }

    log.error('Auth controller error', {
        route,
        error,
    });

    return NextResponse.json(
        {
            success: false,
            error: fallbackMessage,
        },
        { status: 500 }
    );
}

export async function login(request: Request): Promise<Response> {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
        return NextResponse.json(
            { success: false, error: 'Server configuration error: JWT_SECRET not set' },
            { status: 500 }
        );
    }

    try {
        const body = await request.json();
        const payload = loginInputSchema.parse(body);
        const result = await loginInService(payload, jwtSecret);
        const response = NextResponse.json({ success: true, data: result });
        return withAuthCookie(response, result.token);
    } catch (error) {
        return handleControllerError(error, '/api/auth/login', 'Login failed');
    }
}

export async function register(request: Request): Promise<Response> {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
        return NextResponse.json(
            { success: false, error: 'Server configuration error: JWT_SECRET not set' },
            { status: 500 }
        );
    }

    try {
        const body = await request.json();
        const payload = registerInputSchema.parse(body);
        const result = await registerInService(
            payload,
            jwtSecret,
            getAuthToken(request) ?? undefined
        );
        const response = NextResponse.json({ success: true, data: result });
        return withAuthCookie(response, result.token);
    } catch (error) {
        return handleControllerError(error, '/api/auth/register', 'Registration failed');
    }
}

export async function me(request: Request): Promise<Response> {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
        return NextResponse.json(
            { success: false, error: 'Server configuration error: JWT_SECRET not set' },
            { status: 500 }
        );
    }

    const token = getAuthToken(request);
    if (!token) {
        return NextResponse.json({ success: false, error: 'No token provided' }, { status: 401 });
    }

    try {
        const user = await getCurrentUserInService(token, jwtSecret);
        return NextResponse.json({ success: true, data: user });
    } catch (error) {
        return handleControllerError(error, '/api/auth/me', 'Failed to fetch user');
    }
}

export async function changePassword(request: Request): Promise<Response> {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
        return NextResponse.json(
            { success: false, error: 'Server configuration error: JWT_SECRET not set' },
            { status: 500 }
        );
    }

    const token = getAuthToken(request);
    if (!token) {
        return NextResponse.json({ success: false, error: 'No token provided' }, { status: 401 });
    }

    try {
        const body = await request.json();
        const payload = changePasswordInputSchema.parse(body);
        const result = await changePasswordInService(token, payload, jwtSecret);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(error, '/api/auth/password', 'Failed to change password');
    }
}
