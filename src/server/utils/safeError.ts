const IS_PRODUCTION = process.env.NODE_ENV === 'production';
export const PUBLIC_SERVICE_UNAVAILABLE_MESSAGE = 'Service temporarily unavailable';

/**
 * Returns a safe error message for API responses.
 *
 * In production, raw error messages are never exposed to the client — they may
 * contain stack traces, SQL queries, file paths, or internal state. Instead, a
 * generic `fallback` message is returned.
 *
 * In development, the original error message is returned for easier debugging.
 *
 * Domain-specific error classes that carry user-facing messages should be
 * handled *before* falling through to this helper (e.g. ZodError, custom
 * validation errors).
 */
export function safeErrorMessage(error: unknown, fallback: string): string {
    if (!IS_PRODUCTION && error instanceof Error) {
        return error.message;
    }

    return fallback;
}
