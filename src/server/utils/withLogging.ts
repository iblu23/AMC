import { log } from '@/lib/logger';

type RouteHandler<TContext = unknown> = (request: Request, context?: TContext) => Promise<Response>;

interface WithLoggingOptions {
    route: string;
}

export function withLogging<TContext = unknown>(
    handler: RouteHandler<TContext>,
    options: WithLoggingOptions
): RouteHandler<TContext> {
    return async (request: Request, context?: TContext): Promise<Response> => {
        const requestId = request.headers.get('x-request-id') ?? 'unknown';
        const startedAt = Date.now();

        log.info('API request started', {
            route: options.route,
            requestId,
            method: request.method,
        });

        try {
            const response = await handler(request, context);
            log.info('API request completed', {
                route: options.route,
                requestId,
                method: request.method,
                status: response.status,
                durationMs: Date.now() - startedAt,
            });
            return response;
        } catch (error) {
            log.error('API request failed', {
                route: options.route,
                requestId,
                method: request.method,
                durationMs: Date.now() - startedAt,
                error,
            });
            throw error;
        }
    };
}
