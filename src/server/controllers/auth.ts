import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { log } from '@/lib/logger';
import {
    AuthDomainError,
    beginWebauthnAuthenticationInService,
    beginWebauthnRegistrationInService,
    changePasswordInService,
    deleteAdminUserInService,
    disableTwoFactorInService,
    finishWebauthnAuthenticationInService,
    finishWebauthnRegistrationInService,
    getTwoFactorStatusInService,
    getCurrentUserInService,
    getJwtSecret,
    initializeTwoFactorSetupInService,
    listWebauthnCredentialsInService,
    listAdminUsersInService,
    loginInService,
    logoutSessionInService,
    regenerateTwoFactorRecoveryCodesInService,
    revokeWebauthnCredentialInService,
    refreshSessionInService,
    registerInService,
    resendAdminEmailVerificationInService,
    terminateAdminUserSessionsInService,
    verifyAdminEmailInService,
    verifyTwoFactorSetupInService,
    getAdminUserSessionOverviewInService,
    getAuditLogsInService,
    resetAdminUserPasswordInService,
    updateAdminUserEmailInService,
    updateAdminUserRoleInService,
} from '@/server/services/authService';
import {
    beginWebauthnAuthenticationInputSchema,
    beginWebauthnRegistrationInputSchema,
    changePasswordInputSchema,
    finishWebauthnAuthenticationInputSchema,
    finishWebauthnRegistrationInputSchema,
    loginInputSchema,
    registerInputSchema,
    resendVerificationInputSchema,
    revokeWebauthnCredentialInputSchema,
    twoFactorActionInputSchema,
    verifyEmailInputSchema,
    verifyTwoFactorInputSchema,
    auditLogQuerySchema,
    resetAdminPasswordInputSchema,
    updateAdminEmailInputSchema,
    updateAdminRoleInputSchema,
} from '@/server/validators/auth';
import { clearFailedAttemptsByIp, getClientIp } from '@/server/utils/rateLimit';
import { parseAuthPositiveIntEnv } from '@/server/security/authEnv';
import { getSafeErrorLogDetails } from '@/lib/safeErrorLog';

const ACCESS_COOKIE_NAME = 'admin_access_token';
const LEGACY_COOKIE_NAME = 'admin_token';
const REFRESH_COOKIE_NAME = 'admin_refresh_token';
const ACCESS_COOKIE_MAX_AGE = parseAuthPositiveIntEnv('AUTH_ACCESS_TOKEN_TTL', 900);
const REFRESH_COOKIE_MAX_AGE = parseAuthPositiveIntEnv('AUTH_REFRESH_TOKEN_TTL', 60 * 60 * 24 * 7);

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
        if (name === ACCESS_COOKIE_NAME || name === LEGACY_COOKIE_NAME) {
            return decodeURIComponent(valueParts.join('='));
        }
    }

    return null;
}

function getAuthToken(request: Request): string | null {
    return getBearerToken(request) ?? getCookieToken(request);
}

function getRefreshTokenFromCookie(request: Request): string | null {
    const cookieHeader = request.headers.get('cookie') ?? '';
    const cookies = cookieHeader
        .split(';')
        .map((item) => item.trim())
        .filter(Boolean);

    for (const cookie of cookies) {
        const [name, ...valueParts] = cookie.split('=');
        if (name === REFRESH_COOKIE_NAME) {
            return decodeURIComponent(valueParts.join('='));
        }
    }

    return null;
}

function withAuthCookies(
    response: NextResponse,
    accessToken: string,
    refreshToken: string
): NextResponse {
    response.cookies.set(ACCESS_COOKIE_NAME, accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: ACCESS_COOKIE_MAX_AGE,
    });

    response.cookies.set(LEGACY_COOKIE_NAME, accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: ACCESS_COOKIE_MAX_AGE,
    });

    response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/auth',
        maxAge: REFRESH_COOKIE_MAX_AGE,
    });

    return response;
}

function clearAuthCookies(response: NextResponse): NextResponse {
    response.cookies.set(ACCESS_COOKIE_NAME, '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 0,
    });

    response.cookies.set(LEGACY_COOKIE_NAME, '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 0,
    });

    response.cookies.set(REFRESH_COOKIE_NAME, '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/auth',
        maxAge: 0,
    });

    return response;
}

function getAuthContext(request: Request) {
    return {
        clientIp: getClientIp(request),
        userAgent: request.headers.get('user-agent') ?? 'unknown',
        acceptLanguage: request.headers.get('accept-language') ?? 'unknown',
        requestId: request.headers.get('x-request-id') ?? 'unknown',
        geoCountry:
            request.headers.get('cf-ipcountry') ??
            request.headers.get('x-vercel-ip-country') ??
            undefined,
        geoCity: request.headers.get('x-vercel-ip-city') ?? undefined,
        geoRegion: request.headers.get('x-vercel-ip-country-region') ?? undefined,
    };
}

function getPrivilegedMfaToken(request: Request): string | undefined {
    const token = request.headers.get('x-admin-mfa-token')?.trim();
    return token && token.length > 0 ? token : undefined;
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
                code: error.code,
            },
            { status: error.statusCode }
        );
    }

    log.error('Auth controller error', {
        route,
        errorName: error instanceof Error ? error.constructor.name : typeof error,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined,
    });

    return NextResponse.json(
        {
            success: false,
            error: fallbackMessage,
        },
        { status: 500 }
    );
}

type LoginInternalErrorClassification = {
    status: number;
    code: string;
    message: string;
};

function getErrorCode(error: unknown): string | undefined {
    if (!error || typeof error !== 'object') {
        return undefined;
    }

    if (typeof (error as { code?: unknown }).code === 'string') {
        return (error as { code: string }).code;
    }

    const cause = (error as { cause?: unknown }).cause;
    if (
        cause &&
        typeof cause === 'object' &&
        typeof (cause as { code?: unknown }).code === 'string'
    ) {
        return (cause as { code: string }).code;
    }

    return undefined;
}

function classifyLoginInternalError(error: unknown): LoginInternalErrorClassification {
    const errorCode = getErrorCode(error);
    const errorMessage =
        typeof (error as { message?: unknown })?.message === 'string'
            ? (error as { message: string }).message.toLowerCase()
            : '';

    if (errorCode === '42P01') {
        return {
            status: 503,
            code: 'AUTH_STORAGE_MISSING_TABLES',
            message:
                'Authentication service is temporarily unavailable due to missing database tables.',
        };
    }

    if (errorCode === '42703') {
        return {
            status: 503,
            code: 'AUTH_STORAGE_SCHEMA_MISMATCH',
            message:
                'Authentication service is temporarily unavailable due to a database schema mismatch.',
        };
    }

    if (
        errorMessage.includes('does not exist') &&
        (errorMessage.includes('column') || errorMessage.includes('relation'))
    ) {
        return {
            status: 503,
            code: 'AUTH_STORAGE_SCHEMA_MISMATCH',
            message:
                'Authentication service is temporarily unavailable due to a database schema mismatch.',
        };
    }

    if (
        errorCode?.startsWith('08') ||
        errorCode === '57P01' ||
        errorCode === 'ETIMEDOUT' ||
        errorCode === 'ECONNREFUSED' ||
        errorCode === 'ECONNRESET' ||
        errorCode === 'ENOTFOUND'
    ) {
        return {
            status: 503,
            code: 'AUTH_STORAGE_UNAVAILABLE',
            message: 'Authentication service is temporarily unavailable. Please try again shortly.',
        };
    }

    return {
        status: 500,
        code: 'AUTH_LOGIN_INTERNAL_ERROR',
        message: 'Login failed due to an internal server error.',
    };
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
        const result = await loginInService(payload, jwtSecret, {
            ...getAuthContext(request),
            clientFingerprint: payload.deviceFingerprint,
        });
        clearFailedAttemptsByIp(getClientIp(request));
        const response = NextResponse.json({ success: true, data: result });
        return withAuthCookies(response, result.accessToken, result.refreshToken);
    } catch (error) {
        const requestId = request.headers.get('x-request-id') ?? 'unknown';

        if (error instanceof SyntaxError) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid JSON payload',
                },
                { status: 400 }
            );
        }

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
                    code: error.code,
                },
                { status: error.statusCode }
            );
        }

        const safeDetails = getSafeErrorLogDetails(error);
        const classification = classifyLoginInternalError(error);

        log.error('Auth login internal failure', {
            route: '/api/auth/login',
            requestId,
            ...safeDetails,
            classifiedCode: classification.code,
            classifiedStatus: classification.status,
        });

        return NextResponse.json(
            {
                success: false,
                error: classification.message,
                code: classification.code,
                requestId,
            },
            { status: classification.status }
        );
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
            getAuthToken(request) ?? undefined,
            getAuthContext(request),
            getPrivilegedMfaToken(request)
        );
        const response = NextResponse.json({ success: true, data: result });

        if (
            'accessToken' in result &&
            'refreshToken' in result &&
            typeof result.accessToken === 'string' &&
            typeof result.refreshToken === 'string'
        ) {
            return withAuthCookies(response, result.accessToken, result.refreshToken);
        }

        return response;
    } catch (error) {
        return handleControllerError(error, '/api/auth/register', 'Registration failed');
    }
}

export async function verifyAdminEmail(request: Request): Promise<Response> {
    try {
        const body = await request.json();
        const payload = verifyEmailInputSchema.parse(body);
        const result = await verifyAdminEmailInService(payload, getAuthContext(request));
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/email-verification/verify',
            'Email verification failed'
        );
    }
}

export async function resendAdminEmailVerification(request: Request): Promise<Response> {
    try {
        const body = await request.json();
        const payload = resendVerificationInputSchema.parse(body);
        const result = await resendAdminEmailVerificationInService(
            payload,
            getAuthContext(request)
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/email-verification/resend',
            'Failed to resend verification email'
        );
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

export async function listAdminUsers(request: Request): Promise<Response> {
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
        const users = await listAdminUsersInService(token, jwtSecret);
        return NextResponse.json({ success: true, data: users });
    } catch (error) {
        return handleControllerError(error, '/api/auth/users', 'Failed to fetch users');
    }
}

export async function deleteAdminUser(request: Request, userId: number): Promise<Response> {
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
        await deleteAdminUserInService(token, userId, jwtSecret);
        return NextResponse.json({ success: true });
    } catch (error) {
        return handleControllerError(error, '/api/auth/users/:id', 'Failed to delete user');
    }
}

export async function getAdminUserSessionOverview(
    request: Request,
    userId: number,
    options?: { auditLimit?: number }
): Promise<Response> {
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
        const overview = await getAdminUserSessionOverviewInService(
            token,
            userId,
            jwtSecret,
            options?.auditLimit
        );
        return NextResponse.json({ success: true, data: overview });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/users/:id/sessions',
            'Failed to fetch user session overview'
        );
    }
}

export async function terminateAdminUserSessions(
    request: Request,
    userId: number
): Promise<Response> {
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
        const result = await terminateAdminUserSessionsInService({
            token,
            targetUserId: userId,
            jwtSecret,
            privilegedMfaToken: getPrivilegedMfaToken(request),
            context: getAuthContext(request),
        });

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/users/:id/sessions',
            'Failed to terminate user sessions'
        );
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

export async function refreshSession(request: Request): Promise<Response> {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
        return NextResponse.json(
            { success: false, error: 'Server configuration error: JWT_SECRET not set' },
            { status: 500 }
        );
    }

    const refreshToken = getRefreshTokenFromCookie(request);
    if (!refreshToken) {
        return NextResponse.json(
            { success: false, error: 'No refresh token provided' },
            { status: 401 }
        );
    }

    try {
        const result = await refreshSessionInService(
            refreshToken,
            jwtSecret,
            getAuthContext(request)
        );
        const response = NextResponse.json({ success: true, data: result });
        return withAuthCookies(response, result.accessToken, result.refreshToken);
    } catch (error) {
        return handleControllerError(error, '/api/auth/refresh', 'Token refresh failed');
    }
}

export async function logout(request: Request): Promise<Response> {
    const refreshToken = getRefreshTokenFromCookie(request);

    if (refreshToken) {
        try {
            await logoutSessionInService(refreshToken, getAuthContext(request));
        } catch {
            // continue with cookie invalidation even if revoke fails
        }
    }

    const response = NextResponse.json({ success: true });
    return clearAuthCookies(response);
}

export async function setupTwoFactor(request: Request): Promise<Response> {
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
        const result = await initializeTwoFactorSetupInService(token, jwtSecret);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/2fa/setup',
            'Failed to setup two-factor auth'
        );
    }
}

export async function verifyTwoFactor(request: Request): Promise<Response> {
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
        const payload = verifyTwoFactorInputSchema.parse(body);
        const result = await verifyTwoFactorSetupInService(token, payload.code, jwtSecret);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/2fa/verify',
            'Failed to verify two-factor auth'
        );
    }
}

export async function regenerateRecoveryCodes(request: Request): Promise<Response> {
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
        const payload = twoFactorActionInputSchema.parse(body);
        const result = await regenerateTwoFactorRecoveryCodesInService(
            token,
            {
                ...payload,
                privilegedMfaToken: payload.privilegedMfaToken ?? getPrivilegedMfaToken(request),
            },
            jwtSecret
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/2fa/recovery-codes',
            'Failed to regenerate recovery codes'
        );
    }
}

export async function disableTwoFactor(request: Request): Promise<Response> {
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
        const payload = twoFactorActionInputSchema.parse(body);
        const result = await disableTwoFactorInService(
            token,
            {
                ...payload,
                privilegedMfaToken: payload.privilegedMfaToken ?? getPrivilegedMfaToken(request),
            },
            jwtSecret
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/2fa/disable',
            'Failed to disable two-factor'
        );
    }
}

export async function twoFactorStatus(request: Request): Promise<Response> {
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
        const result = await getTwoFactorStatusInService(token, jwtSecret);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(error, '/api/auth/2fa/status', 'Failed to fetch 2FA status');
    }
}

export async function beginWebauthnRegistration(request: Request): Promise<Response> {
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
        const payload = beginWebauthnRegistrationInputSchema.parse(body ?? {});
        const result = await beginWebauthnRegistrationInService(
            token,
            payload,
            jwtSecret,
            getAuthContext(request)
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/webauthn/register/options',
            'Failed to begin hardware key registration'
        );
    }
}

export async function finishWebauthnRegistration(request: Request): Promise<Response> {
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
        const payload = finishWebauthnRegistrationInputSchema.parse(body);
        const result = await finishWebauthnRegistrationInService(
            token,
            payload,
            jwtSecret,
            getAuthContext(request)
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/webauthn/register/verify',
            'Failed to complete hardware key registration'
        );
    }
}

export async function beginWebauthnAuthentication(request: Request): Promise<Response> {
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
        const payload = beginWebauthnAuthenticationInputSchema.parse(body);
        const result = await beginWebauthnAuthenticationInService(
            token,
            payload,
            jwtSecret,
            getAuthContext(request)
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/webauthn/authenticate/options',
            'Failed to begin hardware key authentication'
        );
    }
}

export async function finishWebauthnAuthentication(request: Request): Promise<Response> {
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
        const payload = finishWebauthnAuthenticationInputSchema.parse(body);
        const result = await finishWebauthnAuthenticationInService(
            token,
            payload,
            jwtSecret,
            getAuthContext(request)
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/webauthn/authenticate/verify',
            'Failed to complete hardware key authentication'
        );
    }
}

export async function listWebauthnCredentials(request: Request): Promise<Response> {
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
        const result = await listWebauthnCredentialsInService(token, jwtSecret);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/webauthn/credentials',
            'Failed to list hardware keys'
        );
    }
}

export async function revokeWebauthnCredential(request: Request): Promise<Response> {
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
        const payload = revokeWebauthnCredentialInputSchema.parse({
            ...body,
            privilegedMfaToken: body?.privilegedMfaToken ?? getPrivilegedMfaToken(request),
        });

        const result = await revokeWebauthnCredentialInService(
            token,
            payload,
            jwtSecret,
            getAuthContext(request)
        );

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/webauthn/credentials/revoke',
            'Failed to revoke hardware key'
        );
    }
}

// ── Superadmin-only controller functions ───────────────────────────────────

export async function updateAdminUserEmail(request: Request, userId: number): Promise<Response> {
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
        const payload = updateAdminEmailInputSchema.parse(body);
        const result = await updateAdminUserEmailInService({
            token,
            targetUserId: userId,
            payload,
            jwtSecret,
            context: getAuthContext(request),
        });
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/users/:id/email',
            'Failed to update user email'
        );
    }
}

export async function resetAdminUserPassword(request: Request, userId: number): Promise<Response> {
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
        const payload = resetAdminPasswordInputSchema.parse(body);
        const result = await resetAdminUserPasswordInService({
            token,
            targetUserId: userId,
            payload,
            jwtSecret,
            context: getAuthContext(request),
        });
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/users/:id/password',
            'Failed to reset user password'
        );
    }
}

export async function updateAdminUserRole(request: Request, userId: number): Promise<Response> {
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
        const payload = updateAdminRoleInputSchema.parse(body);
        const result = await updateAdminUserRoleInService({
            token,
            targetUserId: userId,
            payload,
            jwtSecret,
            context: getAuthContext(request),
        });
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(
            error,
            '/api/auth/users/:id/role',
            'Failed to update user role'
        );
    }
}

export async function getAuditLogs(request: Request): Promise<Response> {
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
        const url = new URL(request.url);
        const rawQuery = {
            page: url.searchParams.get('page') ?? '1',
            limit: url.searchParams.get('limit') ?? '50',
            eventType: url.searchParams.get('eventType') ?? undefined,
            userId: url.searchParams.get('userId') ?? undefined,
            status: url.searchParams.get('status') ?? undefined,
        };
        const parsedQuery = auditLogQuerySchema.parse(rawQuery);
        const result = await getAuditLogsInService({
            token,
            jwtSecret,
            query: parsedQuery,
        });
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleControllerError(error, '/api/auth/audit-logs', 'Failed to fetch audit logs');
    }
}
