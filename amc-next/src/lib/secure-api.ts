import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { z, ZodSchema } from 'zod';
import {
    checkRateLimit,
    getRateLimitHeaders,
    isRateLimitConfigured,
    RateLimiterKey,
} from './rate-limit';
import { auditLog, auditCritical, AuditSeverity } from './audit';
import { prisma } from './prisma';

export interface SecureApiContext {
    userId: string;
    userEmail: string | null;
    userRole: string;
    ip: string;
    geo: string | null;
}

export interface SecureApiOptions<T extends ZodSchema> {
    /** Rate limiter bucket — defaults to 'api' */
    rateLimit?: RateLimiterKey;
    /** Zod schema for request body validation */
    schema?: T;
    /** Required role(s) — if empty, any authenticated user */
    roles?: string[];
    /** Allow unauthenticated access (public endpoints) */
    public?: boolean;
    /** Audit action name, e.g. 'patient.create' */
    auditAction?: string;
    /** Audit resource type */
    auditResource?: string;
    /** Audit severity */
    auditSeverity?: AuditSeverity;
}

function getClientIp(req: NextRequest): string {
    return (
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        req.headers.get('x-real-ip') ||
        'unknown'
    );
}

export function secureApiHandler<T extends ZodSchema>(
    options: SecureApiOptions<T>,
    handler: (
        req: NextRequest,
        context: SecureApiContext,
        validatedBody: z.infer<T> | null
    ) => Promise<NextResponse>
) {
    return async (
        req: NextRequest,
        _routeContext?: { params: Promise<Record<string, string>> }
    ) => {
        const ip = getClientIp(req);
        const geo = req.headers.get('x-vercel-ip-country') || null;

        // 1. Rate limiting (if Upstash configured)
        if (isRateLimitConfigured()) {
            const limiterKey = options.rateLimit ?? 'api';
            const result = await checkRateLimit(limiterKey, ip);

            if (!result.success) {
                // Log security event
                try {
                    await prisma.securityEvent.create({
                        data: {
                            eventType: 'rate_limit',
                            ip,
                            path: req.nextUrl.pathname,
                            method: req.method,
                            details: { limiter: limiterKey, limit: result.limit },
                            blocked: true,
                        },
                    });
                } catch {
                    /* non-blocking */
                }

                return NextResponse.json(
                    { error: 'Too many requests. Please try again later.' },
                    {
                        status: 429,
                        headers: {
                            ...getRateLimitHeaders(result),
                            'Retry-After': String(Math.ceil((result.reset - Date.now()) / 1000)),
                        },
                    }
                );
            }
        }

        // 2. Authentication (Clerk)
        if (!options.public) {
            const { userId } = await auth();
            if (!userId) {
                await auditCritical({
                    action: 'auth.unauthorized',
                    data: { path: req.nextUrl.pathname, method: req.method, ip },
                });
                return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
            }

            // 3. Role-based access control
            const user = await currentUser();
            const userRole = (user?.publicMetadata?.role as string) || 'patient';
            const userEmail = user?.emailAddresses?.[0]?.emailAddress || null;

            if (options.roles && options.roles.length > 0 && !options.roles.includes(userRole)) {
                await auditCritical({
                    userId,
                    userEmail,
                    userRole,
                    action: 'auth.forbidden',
                    data: {
                        path: req.nextUrl.pathname,
                        method: req.method,
                        requiredRoles: options.roles,
                    },
                });
                return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
            }

            const context: SecureApiContext = { userId, userEmail, userRole, ip, geo };

            // 4. Input validation (Zod)
            let validatedBody: z.infer<T> | null = null;
            if (options.schema && ['POST', 'PUT', 'PATCH'].includes(req.method)) {
                try {
                    const body = await req.json();
                    validatedBody = options.schema.parse(body);
                } catch (error) {
                    if (error instanceof z.ZodError) {
                        return NextResponse.json(
                            {
                                error: 'Validation failed',
                                details: error.errors.map((e) => ({
                                    field: e.path.join('.'),
                                    message: e.message,
                                })),
                            },
                            { status: 400 }
                        );
                    }
                    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
                }
            }

            // 5. Execute handler
            try {
                const response = await handler(req, context, validatedBody);

                // 6. Audit log (non-blocking)
                if (options.auditAction) {
                    auditLog({
                        userId,
                        userEmail,
                        userRole,
                        action: options.auditAction,
                        resource: options.auditResource,
                        severity: options.auditSeverity ?? 'info',
                        data: {
                            method: req.method,
                            path: req.nextUrl.pathname,
                            status: response.status,
                        },
                    }).catch(() => {});
                }

                return response;
            } catch (error) {
                console.error('[SECURE_API] Handler error:', error);
                await auditCritical({
                    userId,
                    userEmail,
                    userRole,
                    action: options.auditAction ? `${options.auditAction}.error` : 'api.error',
                    data: {
                        path: req.nextUrl.pathname,
                        error: (error as Error).message,
                    },
                });
                return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
            }
        }

        // Public endpoint path
        const publicContext: SecureApiContext = {
            userId: 'anonymous',
            userEmail: null,
            userRole: 'guest',
            ip,
            geo,
        };

        let validatedBody: z.infer<T> | null = null;
        if (options.schema && ['POST', 'PUT', 'PATCH'].includes(req.method)) {
            try {
                const body = await req.json();
                validatedBody = options.schema.parse(body);
            } catch (error) {
                if (error instanceof z.ZodError) {
                    return NextResponse.json(
                        {
                            error: 'Validation failed',
                            details: error.errors.map((e) => ({
                                field: e.path.join('.'),
                                message: e.message,
                            })),
                        },
                        { status: 400 }
                    );
                }
                return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
            }
        }

        try {
            const response = await handler(req, publicContext, validatedBody);

            if (options.auditAction) {
                auditLog({
                    action: options.auditAction,
                    severity: options.auditSeverity ?? 'info',
                    data: { method: req.method, path: req.nextUrl.pathname, ip },
                }).catch(() => {});
            }

            return response;
        } catch (error) {
            console.error('[SECURE_API] Public handler error:', error);
            return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
        }
    };
}

/** Convenience: create a secure admin-only handler */
export function adminApiHandler<T extends ZodSchema>(
    options: Omit<SecureApiOptions<T>, 'roles' | 'public'> & { schema?: T },
    handler: (
        req: NextRequest,
        context: SecureApiContext,
        validatedBody: z.infer<T> | null
    ) => Promise<NextResponse>
) {
    return secureApiHandler({ ...options, roles: ['admin', 'superadmin'] }, handler);
}

/** Convenience: create a public handler with rate limiting + validation */
export function publicApiHandler<T extends ZodSchema>(
    options: Omit<SecureApiOptions<T>, 'roles' | 'public'> & { schema?: T },
    handler: (
        req: NextRequest,
        context: SecureApiContext,
        validatedBody: z.infer<T> | null
    ) => Promise<NextResponse>
) {
    return secureApiHandler({ ...options, public: true }, handler);
}
