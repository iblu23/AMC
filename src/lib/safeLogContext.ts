import type { LogContext } from '@/lib/logger';

function isSafeValue(value: unknown): value is string | number | boolean | null {
    return (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
    );
}

export function createSafeLogContext(
    base: Pick<LogContext, 'route' | 'requestId'>,
    metadata: Record<string, unknown>,
    allowedKeys: readonly string[]
): LogContext {
    const context: LogContext = {
        route: base.route,
        requestId: base.requestId,
    };

    for (const key of allowedKeys) {
        if (!(key in metadata)) {
            continue;
        }

        const value = metadata[key];
        if (isSafeValue(value)) {
            context[key] = value;
        }
    }

    return context;
}
