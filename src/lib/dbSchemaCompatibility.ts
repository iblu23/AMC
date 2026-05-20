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
