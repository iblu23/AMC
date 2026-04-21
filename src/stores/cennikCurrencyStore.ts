'use client';

import { create } from 'zustand';
import { persist, subscribeWithSelector } from 'zustand/middleware';
import {
    detectPreferredCurrencyFromBrowser,
    normalizeDisplayCurrency,
    type DisplayCurrency,
} from '@/lib/currency';

export const CENNIK_PREFERRED_CURRENCY_KEY = 'amc-preferred-currency';

interface CennikCurrencyState {
    selectedCurrency: DisplayCurrency;
    hasHydratedCurrency: boolean;
}

interface CennikCurrencyActions {
    setSelectedCurrency: (next: DisplayCurrency) => void;
    hydrateFromBrowserPreference: () => void;
    markHydratedCurrency: () => void;
}

export type CennikCurrencyStore = CennikCurrencyState & CennikCurrencyActions;

function toValidCurrency(currency: DisplayCurrency | null | undefined): DisplayCurrency {
    if (currency && typeof currency === 'string' && currency.length === 3) return currency;
    return 'PLN';
}

export const useCennikCurrencyStore = create<CennikCurrencyStore>()(
    subscribeWithSelector(
        persist(
            (set) => ({
                selectedCurrency: 'PLN',
                hasHydratedCurrency: false,
                setSelectedCurrency: (next) =>
                    set({ selectedCurrency: toValidCurrency(next), hasHydratedCurrency: true }),
                hydrateFromBrowserPreference: () =>
                    set((state) => {
                        if (state.hasHydratedCurrency) return state;
                        const browserPreferred = normalizeDisplayCurrency(
                            detectPreferredCurrencyFromBrowser()
                        );
                        return {
                            selectedCurrency: toValidCurrency(browserPreferred),
                            hasHydratedCurrency: true,
                        };
                    }),
                markHydratedCurrency: () => set({ hasHydratedCurrency: true }),
            }),
            {
                name: CENNIK_PREFERRED_CURRENCY_KEY,
                partialize: (state) => ({ selectedCurrency: state.selectedCurrency }),
            }
        )
    )
);

export const cennikCurrencySelectors = {
    selectedCurrency: (state: CennikCurrencyStore) => state.selectedCurrency,
    hasHydratedCurrency: (state: CennikCurrencyStore) => state.hasHydratedCurrency,
    setSelectedCurrency: (state: CennikCurrencyStore) => state.setSelectedCurrency,
    hydrateFromBrowserPreference: (state: CennikCurrencyStore) =>
        state.hydrateFromBrowserPreference,
    markHydratedCurrency: (state: CennikCurrencyStore) => state.markHydratedCurrency,
};
