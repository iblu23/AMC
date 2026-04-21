'use client';

import { create } from 'zustand';
import { createJSONStorage, persist, subscribeWithSelector } from 'zustand/middleware';
import {
    DEFAULT_PRICE_LIST_VIEW,
    isPriceListView,
    type PriceListView,
} from '@/components/pricing/priceListViewModel';

const CENNIK_PRICE_LIST_VIEW_STORAGE_KEY = 'amc-pricelist-view';
const CENNIK_SEARCH_EXPANDED_KEYS_STORAGE_KEY = 'amc-pricelist-search-subsections';

interface CennikViewPreferencesState {
    priceListView: PriceListView;
}

interface CennikViewPreferencesActions {
    setPriceListView: (next: PriceListView) => void;
}

export type CennikViewPreferencesStore = CennikViewPreferencesState & CennikViewPreferencesActions;

interface CennikSearchExpansionState {
    expandedSearchSubcategoryKeys: string[];
}

interface CennikSearchExpansionActions {
    setExpandedSearchSubcategoryKeys: (next: string[]) => void;
    toggleSearchSubcategoryKey: (key: string) => void;
    syncExpandedSearchSubcategoryKeys: (allowedKeys: string[]) => void;
}

export type CennikSearchExpansionStore = CennikSearchExpansionState & CennikSearchExpansionActions;

function dedupe(values: readonly string[]): string[] {
    return Array.from(new Set(values.filter((value) => value.trim().length > 0)));
}

export const useCennikViewPreferencesStore = create<CennikViewPreferencesStore>()(
    subscribeWithSelector(
        persist(
            (set) => ({
                priceListView: DEFAULT_PRICE_LIST_VIEW,
                setPriceListView: (next) =>
                    set({ priceListView: isPriceListView(next) ? next : DEFAULT_PRICE_LIST_VIEW }),
            }),
            {
                name: CENNIK_PRICE_LIST_VIEW_STORAGE_KEY,
                partialize: (state) => ({ priceListView: state.priceListView }),
                merge: (persistedState, currentState) => {
                    const persisted =
                        (persistedState as Partial<CennikViewPreferencesStore> | undefined) ?? {};
                    return {
                        ...currentState,
                        priceListView: isPriceListView(persisted.priceListView)
                            ? persisted.priceListView
                            : currentState.priceListView,
                    } as CennikViewPreferencesStore;
                },
            }
        )
    )
);

export const useCennikSearchExpansionStore = create<CennikSearchExpansionStore>()(
    subscribeWithSelector(
        persist(
            (set) => ({
                expandedSearchSubcategoryKeys: [],
                setExpandedSearchSubcategoryKeys: (next) =>
                    set({ expandedSearchSubcategoryKeys: dedupe(next) }),
                toggleSearchSubcategoryKey: (key) =>
                    set((state) => ({
                        expandedSearchSubcategoryKeys: state.expandedSearchSubcategoryKeys.includes(
                            key
                        )
                            ? state.expandedSearchSubcategoryKeys.filter(
                                  (existing) => existing !== key
                              )
                            : [...state.expandedSearchSubcategoryKeys, key],
                    })),
                syncExpandedSearchSubcategoryKeys: (allowedKeys) => {
                    const normalizedAllowed = dedupe(allowedKeys);
                    const allowedSet = new Set(normalizedAllowed);
                    set((state) => {
                        const next = state.expandedSearchSubcategoryKeys.filter(
                            (value) => allowedSet.has(value)
                        );
                        if (
                            next.length === state.expandedSearchSubcategoryKeys.length &&
                            next.every((v, i) => v === state.expandedSearchSubcategoryKeys[i])
                        ) {
                            return state;
                        }
                        return { expandedSearchSubcategoryKeys: next };
                    });
                },
            }),
            {
                name: CENNIK_SEARCH_EXPANDED_KEYS_STORAGE_KEY,
                storage: createJSONStorage(() => sessionStorage),
                partialize: (state) => ({
                    expandedSearchSubcategoryKeys: state.expandedSearchSubcategoryKeys,
                }),
                merge: (persistedState, currentState) => {
                    const persisted =
                        (persistedState as Partial<CennikSearchExpansionStore> | undefined) ?? {};
                    return {
                        ...currentState,
                        expandedSearchSubcategoryKeys: Array.isArray(
                            persisted.expandedSearchSubcategoryKeys
                        )
                            ? dedupe(persisted.expandedSearchSubcategoryKeys)
                            : currentState.expandedSearchSubcategoryKeys,
                    } as CennikSearchExpansionStore;
                },
            }
        )
    )
);

export const cennikViewPreferencesSelectors = {
    priceListView: (state: CennikViewPreferencesStore) => state.priceListView,
    setPriceListView: (state: CennikViewPreferencesStore) => state.setPriceListView,
};

export const cennikSearchExpansionSelectors = {
    expandedSearchSubcategoryKeys: (state: CennikSearchExpansionStore) =>
        state.expandedSearchSubcategoryKeys,
    setExpandedSearchSubcategoryKeys: (state: CennikSearchExpansionStore) =>
        state.setExpandedSearchSubcategoryKeys,
    toggleSearchSubcategoryKey: (state: CennikSearchExpansionStore) =>
        state.toggleSearchSubcategoryKey,
    syncExpandedSearchSubcategoryKeys: (state: CennikSearchExpansionStore) =>
        state.syncExpandedSearchSubcategoryKeys,
};
