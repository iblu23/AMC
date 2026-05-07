'use client';

import { create } from 'zustand';
import { persist, subscribeWithSelector } from 'zustand/middleware';

import type { PriceListView } from '@/components/pricing/priceListViewModel';

const CENNIK_PRICE_LIST_VIEW_STORAGE_KEY = 'amc-pricelist-view';

interface CennikViewPreferencesState {
    priceListView: PriceListView;
}

interface CennikViewPreferencesActions {
    setPriceListView: (next: PriceListView) => void;
}

export type CennikViewPreferencesStore = CennikViewPreferencesState & CennikViewPreferencesActions;

export const useCennikViewPreferencesStore = create<CennikViewPreferencesStore>()(
    subscribeWithSelector(
        persist(
            (set) => ({
                priceListView: 'list',
                // Force list view only - card view is removed
                setPriceListView: (_next) => set({ priceListView: 'list' }),
            }),
            {
                name: CENNIK_PRICE_LIST_VIEW_STORAGE_KEY,
                partialize: (state) => ({ priceListView: state.priceListView }),
                merge: (_persistedState, currentState) => {
                    // Always force 'list' view, ignore persisted 'card' values from localStorage
                    return {
                        ...currentState,
                        priceListView: 'list',
                    } as CennikViewPreferencesStore;
                },
            }
        )
    )
);

export const cennikViewPreferencesSelectors = {
    priceListView: (state: CennikViewPreferencesStore) => state.priceListView,
    setPriceListView: (state: CennikViewPreferencesStore) => state.setPriceListView,
};
