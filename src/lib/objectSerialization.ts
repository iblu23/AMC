import { safeJsonStringify } from '@/lib/safeJson';

export function areJsonValuesEqual(left: unknown, right: unknown): boolean {
    return safeJsonStringify(left) === safeJsonStringify(right);
}

export function clonePlainData<T>(value: T): T {
    if (typeof globalThis.structuredClone === 'function') {
        try {
            return globalThis.structuredClone(value);
        } catch {
            // fall through
        }
    }

    return JSON.parse(JSON.stringify(value)) as T;
}
