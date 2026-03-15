import { NextRequest, NextResponse } from 'next/server';
import { log } from './logger';
import { getSafeErrorLogDetails } from '../src/lib/safeErrorLog';

interface ErrorHandlingOptions {
    route: string;
}

type AsyncResult<T = NextResponse> = Promise<T> | T;

type RouteHandler<TContext = unknown> = (
    request: NextRequest,
    context: TContext
) => AsyncResult<NextResponse>;

type SsrHandler<T> = () => Promise<T>;

function normalizeRequestId(value: string | null | undefined): string {
    if (typeof value === 'string' && value.length > 0) {
        return value;
    }

    return crypto.randomUUID();
}

function normalizeError(error: unknown): Error {
    if (error instanceof Error) {
        return error;
    }

    if (typeof error === 'string') {
        return new Error(error);
    }

    return new Error('Unknown error');
}

export function withErrorHandling<TContext = unknown>(
    handler: RouteHandler<TContext>,
    options: ErrorHandlingOptions
): RouteHandler<TContext> {
    return async function wrappedHandler(
        request: NextRequest,
        context: TContext
    ): Promise<NextResponse> {
        const requestId = normalizeRequestId(request.headers.get('x-request-id'));

        try {
            const response = await handler(request, context);
            response.headers.set('x-request-id', requestId);
            return response;
        } catch (caught) {
            const error = normalizeError(caught);
            const safeError = getSafeErrorLogDetails(error);

            log.error('API handler crash', {
                route: options.route,
                requestId,
                stack: error.stack,
                ...safeError,
                method: request.method,
            });

            return NextResponse.json(
                { message: 'Internal error', requestId },
                {
                    status: 500,
                    headers: {
                        'x-request-id': requestId,
                    },
                }
            );
        }
    };
}

export async function withSsrErrorHandling<T>(
    handler: SsrHandler<T>,
    options: ErrorHandlingOptions & { requestId?: string }
): Promise<T> {
    const requestId = normalizeRequestId(options.requestId);

    try {
        return await handler();
    } catch (caught) {
        const error = normalizeError(caught);
        const safeError = getSafeErrorLogDetails(error);

        log.error('SSR render crash', {
            route: options.route,
            requestId,
            stack: error.stack,
            ...safeError,
        });

        throw error;
    }
}
