'use client';

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

interface CennikUiState {
    hasHydrated: boolean;
    currencySwitchInFlight: boolean;
    listReady: boolean;
}

interface CennikUiActions {
    setHasHydrated: (next: boolean) => void;
    setCurrencySwitchInFlight: (next: boolean) => void;
    setListReady: (next: boolean) => void;
}

export type CennikUiStore = CennikUiState & CennikUiActions;

export const useCennikUiStore = create<CennikUiStore>()(
    subscribeWithSelector((set) => ({
        hasHydrated: false,
        currencySwitchInFlight: false,
        listReady: false,
        setHasHydrated: (next) => set({ hasHydrated: next }),
        setCurrencySwitchInFlight: (next) => set({ currencySwitchInFlight: next }),
        setListReady: (next) => set({ listReady: next }),
    }))
);

export const cennikUiSelectors = {
    hasHydrated: (state: CennikUiStore) => state.hasHydrated,
    currencySwitchInFlight: (state: CennikUiStore) => state.currencySwitchInFlight,
    listReady: (state: CennikUiStore) => state.listReady,
    setHasHydrated: (state: CennikUiStore) => state.setHasHydrated,
    setCurrencySwitchInFlight: (state: CennikUiStore) => state.setCurrencySwitchInFlight,
    setListReady: (state: CennikUiStore) => state.setListReady,
};
