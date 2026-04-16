import { useEffect, useMemo, useRef, useState } from 'react';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function dedupeStrings(values: readonly string[]): string[] {
    return Array.from(new Set(values.filter((value) => value.length > 0)));
}

export function buildExpandedKeysSignature(allowedKeys: readonly string[]): string {
    return JSON.stringify(dedupeStrings(allowedKeys));
}

function parseExpandedKeysSignature(signature: string): string[] {
    try {
        const parsed = JSON.parse(signature);
        if (!Array.isArray(parsed)) {
            return [];
        }

        return dedupeStrings(parsed.filter((value): value is string => typeof value === 'string'));
    } catch {
        return [];
    }
}

export function normalizePersistedExpandedKeys(
    rawValue: unknown,
    allowedKeys: readonly string[]
): string[] {
    const uniqueAllowedKeys = dedupeStrings(allowedKeys);

    if (uniqueAllowedKeys.length === 0) {
        return [];
    }

    if (!Array.isArray(rawValue)) {
        return uniqueAllowedKeys;
    }

    const requestedKeys = dedupeStrings(
        rawValue.filter((value): value is string => typeof value === 'string')
    );

    if (requestedKeys.length === 0) {
        return [];
    }

    const allowedKeySet = new Set(uniqueAllowedKeys);
    const filteredKeys = requestedKeys.filter((key) => allowedKeySet.has(key));

    return filteredKeys.length > 0 ? filteredKeys : uniqueAllowedKeys;
}

export function readPersistedExpandedKeys(
    storageKey: string,
    allowedKeys: readonly string[],
    storage: StorageLike | null | undefined
): string[] {
    const uniqueAllowedKeys = dedupeStrings(allowedKeys);

    if (!storage || uniqueAllowedKeys.length === 0) {
        return uniqueAllowedKeys;
    }

    const storedRaw = storage.getItem(storageKey);
    if (!storedRaw) {
        return uniqueAllowedKeys;
    }

    try {
        return normalizePersistedExpandedKeys(JSON.parse(storedRaw), uniqueAllowedKeys);
    } catch {
        return uniqueAllowedKeys;
    }
}

export function usePersistedExpandedKeys(storageKey: string, allowedKeys: readonly string[]) {
    const signature = buildExpandedKeysSignature(allowedKeys);
    const stableAllowedKeys = useMemo(() => parseExpandedKeysSignature(signature), [signature]);
    const hydratedSnapshotRef = useRef<string | null>(null);
    const skipPersistRef = useRef(true);
    const [expandedKeys, setExpandedKeys] = useState<string[]>(stableAllowedKeys);

    useEffect(() => {
        const snapshot = `${storageKey}::${signature}`;
        if (hydratedSnapshotRef.current === snapshot) {
            return;
        }

        hydratedSnapshotRef.current = snapshot;
        skipPersistRef.current = true;

        if (typeof window === 'undefined') {
            setExpandedKeys(stableAllowedKeys);
            return;
        }

        setExpandedKeys(
            readPersistedExpandedKeys(storageKey, stableAllowedKeys, window.sessionStorage)
        );
    }, [signature, stableAllowedKeys, storageKey]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        if (skipPersistRef.current) {
            skipPersistRef.current = false;
            return;
        }

        window.sessionStorage.setItem(storageKey, JSON.stringify(expandedKeys));
    }, [expandedKeys, storageKey]);

    return [expandedKeys, setExpandedKeys] as const;
}
