'use client';

/**
 * usePersistedPriceListView
 * ---------------------------------------------------------------
 * Hydration-safe localStorage wrapper for the price-list view toggle
 * and sort selection.
 *
 * Safety model:
 *   • Server render uses the provided defaults (so SSR/CSR output
 *     matches) and a hydration guard suppresses the first persist
 *     write, preventing a spurious localStorage write on mount.
 *   • `storage === 'localStorage'` is survived gracefully when
 *     disabled (private mode, quota exceeded) — the hook silently
 *     degrades to in-memory state.
 *
 * The two hooks share the same infrastructure via `usePersistedEnum`
 * so adding a third axis (e.g. "density") is a one-line call.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
    DEFAULT_PRICE_LIST_SORT,
    DEFAULT_PRICE_LIST_VIEW,
    isPriceListSortMode,
    isPriceListView,
    type PriceListSortMode,
    type PriceListView,
} from '@/components/pricing/priceListViewModel';

const PRICE_LIST_VIEW_STORAGE_KEY = 'amc-pricelist-view';
const PRICE_LIST_SORT_STORAGE_KEY = 'amc-pricelist-sort';

function readPersisted(storageKey: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
        return window.localStorage.getItem(storageKey);
    } catch {
        return null;
    }
}

function writePersisted(storageKey: string, value: string): void {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(storageKey, value);
    } catch {
        /* ignore quota / private-mode failures */
    }
}

/* ── Generic enum hook ─────────────────────────────────────────────── */

interface UsePersistedEnumOptions<T extends string> {
    storageKey: string;
    defaultValue: T;
    guard: (value: unknown) => value is T;
}

function usePersistedEnum<T extends string>({
    storageKey,
    defaultValue,
    guard,
}: UsePersistedEnumOptions<T>): readonly [T, (next: T) => void] {
    const [value, setValue] = useState<T>(defaultValue);
    const hydratedRef = useRef(false);

    useEffect(() => {
        const persisted = readPersisted(storageKey);
        if (guard(persisted)) {
            setValue(persisted);
        }
        hydratedRef.current = true;
    }, [storageKey, guard]);

    useEffect(() => {
        if (!hydratedRef.current) return;
        writePersisted(storageKey, value);
    }, [storageKey, value]);

    const setter = useCallback((next: T) => {
        setValue(next);
    }, []);

    return [value, setter] as const;
}

/* ── Public hooks ─────────────────────────────────────────────────── */

export function usePersistedPriceListView(): readonly [PriceListView, (view: PriceListView) => void] {
    return usePersistedEnum({
        storageKey: PRICE_LIST_VIEW_STORAGE_KEY,
        defaultValue: DEFAULT_PRICE_LIST_VIEW,
        guard: isPriceListView,
    });
}

export function usePersistedPriceListSort(): readonly [
    PriceListSortMode,
    (mode: PriceListSortMode) => void,
] {
    return usePersistedEnum({
        storageKey: PRICE_LIST_SORT_STORAGE_KEY,
        defaultValue: DEFAULT_PRICE_LIST_SORT,
        guard: isPriceListSortMode,
    });
}

export {
    PRICE_LIST_VIEW_STORAGE_KEY,
    PRICE_LIST_SORT_STORAGE_KEY,
};
