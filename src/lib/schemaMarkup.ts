type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseJsonLdSchemaMarkup(input: unknown): JsonObject | JsonObject[] | null {
    if (!input) return null;

    const parsed = (() => {
        if (typeof input !== 'string') return input;
        const trimmed = input.trim();
        if (!trimmed) return null;
        try {
            return JSON.parse(trimmed);
        } catch {
            return null;
        }
    })();

    if (!parsed) return null;

    if (Array.isArray(parsed)) {
        const validObjects = parsed.filter(isObject);
        return validObjects.length > 0 ? validObjects : null;
    }

    return isObject(parsed) ? parsed : null;
}
