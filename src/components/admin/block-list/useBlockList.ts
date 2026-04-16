'use client';

import { useCallback } from 'react';

// ---------------------------------------------------------------------------
// Generic block-list operations shared across procedure editors.
//
// Each item must have at least `{ id: string }`. The hook provides add,
// remove, duplicate, move (up/down), and arbitrary update — all using
// immutable state via a caller-supplied `commit` callback.
// ---------------------------------------------------------------------------

/** Minimal contract every block/section item must satisfy. */
export interface BlockListItem {
    id: string;
}

/** Generate a unique block id with a human-readable prefix. */
export function nextBlockId(prefix = 'blk'): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

interface UseBlockListOptions<T extends BlockListItem> {
    /** Current items, expected to be pre-sorted by the caller. */
    items: T[];
    /** Immutable commit — receives the next items array. */
    commit: (next: T[]) => void;
    /** Factory called when duplicating an item: must return a fresh clone with a new `id`. */
    cloneItem: (source: T) => T;
}

export function useBlockList<T extends BlockListItem>({
    items,
    commit,
    cloneItem,
}: UseBlockListOptions<T>) {
    const updateItem = useCallback(
        (id: string, updates: Partial<T>) => {
            commit(items.map((item) => (item.id === id ? ({ ...item, ...updates } as T) : item)));
        },
        [items, commit]
    );

    const removeItem = useCallback(
        (id: string) => {
            commit(items.filter((item) => item.id !== id));
        },
        [items, commit]
    );

    const duplicateItem = useCallback(
        (id: string) => {
            const idx = items.findIndex((item) => item.id === id);
            if (idx === -1) return;
            const clone = cloneItem(items[idx]);
            const next = [...items];
            next.splice(idx + 1, 0, clone);
            commit(next);
        },
        [items, commit, cloneItem]
    );

    const moveItem = useCallback(
        (id: string, direction: 'up' | 'down') => {
            const idx = items.findIndex((item) => item.id === id);
            if (idx === -1) return;
            const target = direction === 'up' ? idx - 1 : idx + 1;
            if (target < 0 || target >= items.length) return;
            const next = [...items];
            const [moved] = next.splice(idx, 1);
            next.splice(target, 0, moved);
            commit(next);
        },
        [items, commit]
    );

    const appendItem = useCallback(
        (item: T) => {
            commit([...items, item]);
        },
        [items, commit]
    );

    const insertAfter = useCallback(
        (afterId: string, item: T) => {
            const idx = items.findIndex((i) => i.id === afterId);
            const next = [...items];
            next.splice(idx === -1 ? next.length : idx + 1, 0, item);
            commit(next);
        },
        [items, commit]
    );

    return {
        updateItem,
        removeItem,
        duplicateItem,
        moveItem,
        appendItem,
        insertAfter,
    };
}
