import { NextRequest, NextResponse } from 'next/server';
import { log } from './logger';
import { getSafeErrorLogDetails } from '../src/lib/safeErrorLog';

interface ErrorHandlingOptions {
    route: string;
}

type AsyncResult<T = Response> = Promise<T> | T;

type RouteHandler<TRequest extends Request = NextRequest, TContext = unknown> = (
    request: TRequest,
    context: TContext
) => AsyncResult<Response>;

type WrappedRouteHandler<TRequest extends Request = NextRequest, TContext = unknown> = (
    request: TRequest,
    context?: TContext
) => Promise<Response>;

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

export function withErrorHandling<TRequest extends Request = NextRequest, TContext = unknown>(
    handler: RouteHandler<TRequest, TContext>,
    options: ErrorHandlingOptions
): WrappedRouteHandler<TRequest, TContext> {
    return async function wrappedHandler(request: TRequest, context?: TContext): Promise<Response> {
        const requestId = normalizeRequestId(request.headers.get('x-request-id'));

        try {
            const response = await handler(request, context as TContext);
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
                { success: false, error: 'Internal error', requestId },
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
