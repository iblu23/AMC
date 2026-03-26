import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { log } from './logger';
import { getSafeErrorLogDetails } from '../src/lib/safeErrorLog';
import { classifyEndpoint, getLatencyBudget, type EndpointTier } from './endpointTiers';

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
    const tier: EndpointTier = classifyEndpoint(options.route);
    const budget = getLatencyBudget(tier);

    return async function wrappedHandler(request: TRequest, context?: TContext): Promise<Response> {
        const requestId = normalizeRequestId(request.headers.get('x-request-id'));
        const startTime = performance.now();

        // Set Sentry context tags for this request scope
        setSentryRequestTags(request, options.route, tier);

        try {
            const response = await handler(request, context as TContext);
            response.headers.set('x-request-id', requestId);

            emitLatencyLog(
                request,
                response.status,
                requestId,
                startTime,
                options.route,
                tier,
                budget
            );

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

            emitLatencyLog(request, 500, requestId, startTime, options.route, tier, budget);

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

function setSentryRequestTags(request: Request, route: string, tier: EndpointTier): void {
    const scope = Sentry.getCurrentScope();
    const locale = extractLocale(request);
    const isAuthenticated =
        request.headers.has('authorization') ||
        request.headers.get('cookie')?.includes('token') === true;
    const geoCountry = request.headers.get('x-geo-country') ?? 'unknown';

    scope.setTag('locale', locale);
    scope.setTag('userTier', isAuthenticated ? 'authenticated' : 'public');
    scope.setTag('geoRegion', mapCountryToRegion(geoCountry));
    scope.setTag('endpointTier', tier);
    scope.setTag('route', route);
}

function mapCountryToRegion(country: string): string {
    const upper = country.toUpperCase();
    if (upper === 'US') return 'US';
    if (upper === 'GB') return 'UK';
    const euCountries = new Set([
        'PL',
        'DE',
        'FR',
        'IT',
        'ES',
        'NL',
        'BE',
        'AT',
        'SE',
        'DK',
        'FI',
        'IE',
        'PT',
        'CZ',
        'SK',
        'HU',
        'RO',
        'BG',
        'HR',
        'SI',
        'LT',
        'LV',
        'EE',
        'LU',
        'MT',
        'CY',
        'GR',
        'NO',
        'CH',
    ]);
    if (euCountries.has(upper)) return 'EU';
    return 'other';
}

function extractLocale(request: Request): string {
    const url = new URL(request.url, 'http://localhost');
    const acceptLang = request.headers.get('accept-language');
    const pathLocale = url.searchParams.get('locale');
    if (pathLocale) return pathLocale;
    if (acceptLang) return acceptLang.split(',')[0].trim().substring(0, 5);
    return 'unknown';
}

function emitLatencyLog(
    request: Request,
    statusCode: number,
    requestId: string,
    startTime: number,
    route: string,
    tier: EndpointTier,
    budget: { p95WarnMs: number; p99ErrorMs: number }
): void {
    const durationMs = Math.round(performance.now() - startTime);
    const locale = extractLocale(request);
    const isAuthenticated =
        request.headers.has('authorization') ||
        request.headers.get('cookie')?.includes('token') === true;

    const ctx = {
        route,
        requestId,
        endpoint: route,
        method: request.method,
        statusCode,
        durationMs,
        locale,
        isAuthenticated,
        tier,
    };

    if (durationMs >= budget.p99ErrorMs) {
        log.error('Endpoint latency exceeded p99 budget', ctx);
    } else if (durationMs >= budget.p95WarnMs) {
        log.warn('Endpoint latency exceeded p95 budget', ctx);
    } else {
        log.info('API request completed', ctx);
    }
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
