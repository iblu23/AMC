import { useEffect, useMemo, useRef, useState } from 'react';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;
type DefaultExpansionMode = 'all' | 'none';

interface UsePersistedExpandedKeysOptions {
    defaultExpanded?: DefaultExpansionMode;
}

function dedupeStrings(values: readonly string[]): string[] {
    return Array.from(new Set(values.filter((value) => value.length > 0)));
}

function getDefaultExpandedKeys(
    allowedKeys: readonly string[],
    defaultExpanded: DefaultExpansionMode
): string[] {
    return defaultExpanded === 'none' ? [] : dedupeStrings(allowedKeys);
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
    allowedKeys: readonly string[],
    defaultExpanded: DefaultExpansionMode = 'all'
): string[] {
    const uniqueAllowedKeys = dedupeStrings(allowedKeys);

    if (uniqueAllowedKeys.length === 0) {
        return [];
    }

    if (!Array.isArray(rawValue)) {
        return getDefaultExpandedKeys(uniqueAllowedKeys, defaultExpanded);
    }

    const requestedKeys = dedupeStrings(
        rawValue.filter((value): value is string => typeof value === 'string')
    );

    if (requestedKeys.length === 0) {
        return [];
    }

    const allowedKeySet = new Set(uniqueAllowedKeys);
    const filteredKeys = requestedKeys.filter((key) => allowedKeySet.has(key));

    return filteredKeys.length > 0
        ? filteredKeys
        : getDefaultExpandedKeys(uniqueAllowedKeys, defaultExpanded);
}

export function readPersistedExpandedKeys(
    storageKey: string,
    allowedKeys: readonly string[],
    storage: StorageLike | null | undefined,
    defaultExpanded: DefaultExpansionMode = 'all'
): string[] {
    const uniqueAllowedKeys = dedupeStrings(allowedKeys);

    if (!storage || uniqueAllowedKeys.length === 0) {
        return getDefaultExpandedKeys(uniqueAllowedKeys, defaultExpanded);
    }

    const storedRaw = storage.getItem(storageKey);
    if (!storedRaw) {
        return getDefaultExpandedKeys(uniqueAllowedKeys, defaultExpanded);
    }

    try {
        return normalizePersistedExpandedKeys(
            JSON.parse(storedRaw),
            uniqueAllowedKeys,
            defaultExpanded
        );
    } catch {
        return getDefaultExpandedKeys(uniqueAllowedKeys, defaultExpanded);
    }
}

export function usePersistedExpandedKeys(
    storageKey: string,
    allowedKeys: readonly string[],
    options: UsePersistedExpandedKeysOptions = {}
) {
    const { defaultExpanded = 'all' } = options;
    const signature = buildExpandedKeysSignature(allowedKeys);
    const stableAllowedKeys = useMemo(() => parseExpandedKeysSignature(signature), [signature]);
    const hydratedSnapshotRef = useRef<string | null>(null);
    const skipPersistRef = useRef(true);
    const [expandedKeys, setExpandedKeys] = useState<string[]>(() =>
        getDefaultExpandedKeys(stableAllowedKeys, defaultExpanded)
    );

    useEffect(() => {
        const snapshot = `${storageKey}::${signature}`;
        if (hydratedSnapshotRef.current === snapshot) {
            return;
        }

        hydratedSnapshotRef.current = snapshot;
        skipPersistRef.current = true;

        if (typeof window === 'undefined') {
            setExpandedKeys(getDefaultExpandedKeys(stableAllowedKeys, defaultExpanded));
            return;
        }

        setExpandedKeys(
            readPersistedExpandedKeys(
                storageKey,
                stableAllowedKeys,
                window.sessionStorage,
                defaultExpanded
            )
        );
    }, [defaultExpanded, signature, stableAllowedKeys, storageKey]);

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
