type SeenStore = WeakSet<object> | Set<object>;

function createSeenStore(): SeenStore {
    if (typeof WeakSet === 'function') {
        return new WeakSet<object>();
    }

    return new Set<object>();
}

function hasSeen(seen: SeenStore, value: object): boolean {
    return seen.has(value);
}

function markSeen(seen: SeenStore, value: object): void {
    seen.add(value);
}

function createSafeReplacer() {
    const seen = createSeenStore();

    return (_key: string, value: unknown): unknown => {
        if (typeof value === 'bigint') {
            return value.toString();
        }

        if (typeof value === 'function') {
            return `[Function ${value.name || 'anonymous'}]`;
        }

        if (typeof value === 'symbol') {
            return value.toString();
        }

        if (value instanceof Error) {
            return {
                name: value.name,
                message: value.message,
                stack: value.stack ?? null,
            };
        }

        if (value instanceof Map) {
            return {
                __type: 'Map',
                value: Array.from(value.entries()),
            };
        }

        if (value instanceof Set) {
            return {
                __type: 'Set',
                value: Array.from(value.values()),
            };
        }

        if (value && typeof value === 'object') {
            if (hasSeen(seen, value)) {
                return '[Circular]';
            }

            markSeen(seen, value);
        }

        return value;
    };
}

function fallbackStringify(value: unknown, seen: SeenStore = createSeenStore()): string {
    if (value === null) {
        return 'null';
    }

    if (typeof value === 'string') {
        return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }

    if (typeof value === 'bigint') {
        return `"${value.toString()}"`;
    }

    if (typeof value === 'undefined') {
        return '"[undefined]"';
    }

    if (typeof value === 'function') {
        return `"[Function ${value.name || 'anonymous'}]"`;
    }

    if (typeof value === 'symbol') {
        return `"${value.toString()}"`;
    }

    if (value instanceof Date) {
        return `"${value.toISOString()}"`;
    }

    if (value instanceof Error) {
        return fallbackStringify(
            {
                name: value.name,
                message: value.message,
                stack: value.stack ?? null,
            },
            seen
        );
    }

    if (Array.isArray(value)) {
        if (hasSeen(seen, value)) {
            return '"[Circular]"';
        }

        markSeen(seen, value);
        return `[${value.map((item) => fallbackStringify(item, seen)).join(',')}]`;
    }

    if (value && typeof value === 'object') {
        if (hasSeen(seen, value)) {
            return '"[Circular]"';
        }

        markSeen(seen, value);

        const entries = Object.entries(value as Record<string, unknown>).map(
            ([key, nestedValue]) => {
                return `"${key}":${fallbackStringify(nestedValue, seen)}`;
            }
        );

        return `{${entries.join(',')}}`;
    }

    return `"${String(value)}"`;
}

export function safeJsonStringify(value: unknown, spacing?: number): string {
    try {
        if (typeof JSON !== 'undefined' && typeof JSON.stringify === 'function') {
            const serialized = JSON.stringify(value, createSafeReplacer(), spacing);
            if (typeof serialized === 'string') {
                return serialized;
            }

            return String(serialized);
        }
    } catch {
        return fallbackStringify(value);
    }

    return fallbackStringify(value);
}
