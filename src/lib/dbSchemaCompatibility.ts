function getErrorCode(candidate: unknown): string {
    if (!candidate || typeof candidate !== 'object') return '';
    if ('code' in candidate) {
        return String((candidate as { code?: unknown }).code ?? '');
    }
    return '';
}

function getErrorMessage(candidate: unknown): string {
    if (candidate instanceof Error) return candidate.message;
    if (!candidate || typeof candidate !== 'object') return '';
    if ('message' in candidate) {
        return String((candidate as { message?: unknown }).message ?? '');
    }
    return '';
}

/** Unwrap Drizzle/pg errors (including nested `.cause`) for logging and user-facing messages. */
export function getPostgresErrorCode(error: unknown): string | null {
    const stack = [error];
    while (stack.length > 0) {
        const current = stack.pop();
        if (!current) continue;
        const code = getErrorCode(current);
        if (code) return code;
        if (
            current &&
            typeof current === 'object' &&
            'cause' in current &&
            (current as { cause?: unknown }).cause
        ) {
            stack.push((current as { cause?: unknown }).cause);
        }
    }
    return null;
}

/** Prefer the inner Postgres message over Drizzle's generic "Failed query: …" wrapper. */
export function getPostgresErrorMessage(error: unknown): string {
    const stack = [error];
    let drizzleMessage = '';

    while (stack.length > 0) {
        const current = stack.pop();
        if (!current) continue;

        const message = getErrorMessage(current);
        if (message) {
            if (message.startsWith('Failed query:')) {
                drizzleMessage = drizzleMessage || message;
            } else {
                return message;
            }
        }

        if (
            current &&
            typeof current === 'object' &&
            'cause' in current &&
            (current as { cause?: unknown }).cause
        ) {
            stack.push((current as { cause?: unknown }).cause);
        }
    }

    return drizzleMessage || (error instanceof Error ? error.message : String(error));
}

export function formatDatabaseErrorForAdmin(error: unknown): string {
    const code = getPostgresErrorCode(error);
    const message = getPostgresErrorMessage(error);

    if (code === '23503') {
        return `Data integrity error: a referenced record is missing (${message})`;
    }
    if (code === '23505') {
        return `Duplicate entry: this procedure/location page may already exist (${message})`;
    }
    if (code === '42P01' || code === '42703' || message.toLowerCase().includes('does not exist')) {
        return `Database schema is out of date — run migrations (${message})`;
    }
    if (message.startsWith('Failed query:')) {
        return message;
    }
    return message || 'Unknown database error';
}

/** True when Postgres reports a missing relation/column (pre-migration schema). */
export function isSchemaCompatibilityError(error: unknown): boolean {
    const stack = [error];

    while (stack.length > 0) {
        const current = stack.pop();
        if (!current) continue;

        const code = getErrorCode(current);
        if (code === '42P01' || code === '42703') {
            return true;
        }

        const message = getErrorMessage(current).toLowerCase();
        if (message.includes('does not exist')) {
            return true;
        }

        if (
            current &&
            typeof current === 'object' &&
            'cause' in current &&
            (current as { cause?: unknown }).cause
        ) {
            stack.push((current as { cause?: unknown }).cause);
        }
    }

    return false;
}
