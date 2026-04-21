'use server';

import { cookies } from 'next/headers';
import { normalizeDisplayCurrency } from '@/lib/currency';
import {
    CURRENCY_PREFERENCE_COOKIE,
    ensureVisitorToken,
    setCurrencyPreference,
} from '@/server/services/currencyPreferencesService';

/**
 * Server Action: persist the user's selected display currency.
 * Replaces the client-side `apiService.updateCurrencyPreference()` call,
 * eliminating a round-trip JS bundle and an explicit fetch from the browser.
 *
 * The visitor token cookie is set (or preserved) so that the preference
 * survives across sessions without requiring an account.
 */
export async function updateCurrencyPreferenceAction(currency: string): Promise<void> {
    const normalized = normalizeDisplayCurrency(currency) ?? 'PLN';
    const cookieStore = await cookies();
    const visitorToken = ensureVisitorToken(
        cookieStore.get(CURRENCY_PREFERENCE_COOKIE)?.value ?? null
    );

    await setCurrencyPreference({ currency: normalized, visitorToken });

    // Ensure the visitor token cookie is present for future reads.
    if (!cookieStore.get(CURRENCY_PREFERENCE_COOKIE)?.value) {
        cookieStore.set({
            name: CURRENCY_PREFERENCE_COOKIE,
            value: visitorToken,
            httpOnly: true,
            sameSite: 'lax',
            path: '/',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 60 * 24 * 365,
        });
    }
}
