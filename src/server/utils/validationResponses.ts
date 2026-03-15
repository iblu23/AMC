import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { log } from '@/lib/logger';

type ValidationIssue = {
    field: string;
    message: string;
};

export function zodIssues(error: ZodError): ValidationIssue[] {
    return error.issues.map((issue) => ({
        field: issue.path.join('.') || 'payload',
        message: issue.message,
    }));
}

export function validationErrorResponse(options: {
    route: string;
    message: string;
    status?: number;
    requestId?: string;
    issues?: ValidationIssue[];
}) {
    log.warn('Validation failure', {
        route: options.route,
        requestId: options.requestId,
        issues: options.issues,
        message: options.message,
    });

    return NextResponse.json(
        {
            success: false,
            error: options.message,
            ...(options.issues?.length ? { issues: options.issues } : {}),
        },
        { status: options.status ?? 400 }
    );
}

export function rateLimitErrorResponse(options: {
    route: string;
    retryAfterSeconds: number;
    requestId?: string;
}) {
    log.warn('Rate limit exceeded', {
        route: options.route,
        requestId: options.requestId,
        retryAfterSeconds: options.retryAfterSeconds,
    });

    return NextResponse.json(
        {
            success: false,
            error: 'Too many requests. Please try again later.',
        },
        {
            status: 429,
            headers: {
                'Retry-After': String(options.retryAfterSeconds),
            },
        }
    );
}
