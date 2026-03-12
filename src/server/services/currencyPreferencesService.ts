import { randomUUID } from 'node:crypto';
import { normalizeDisplayCurrency, type DisplayCurrency } from '@/lib/currency';
import {
    getCurrencyPreferenceByAdminUserId,
    getCurrencyPreferenceByVisitorToken,
    upsertCurrencyPreferenceForAdminUser,
    upsertCurrencyPreferenceForVisitor,
} from '@/server/repositories/currencyPreferences.repository';

export const CURRENCY_PREFERENCE_COOKIE = 'amc_currency_pref_token';

export interface CurrencyPreferenceSnapshot {
    currency: DisplayCurrency;
    source: 'admin-user' | 'visitor-token' | 'default';
    updatedAt: string | null;
    visitorToken: string;
}

export function ensureVisitorToken(currentToken: string | null | undefined): string {
    if (typeof currentToken === 'string' && currentToken.trim().length > 0) {
        return currentToken.trim();
    }

    return randomUUID();
}

export async function getCurrencyPreference(input: {
    adminUserId?: number | null;
    visitorToken: string;
    defaultCurrency: DisplayCurrency;
}): Promise<CurrencyPreferenceSnapshot> {
    const adminUserId = input.adminUserId ?? null;

    if (adminUserId != null) {
        const byUser = await getCurrencyPreferenceByAdminUserId(adminUserId);
        const normalized = normalizeDisplayCurrency(byUser?.preferred_currency);
        if (normalized) {
            return {
                currency: normalized,
                source: 'admin-user',
                updatedAt: byUser?.updated_at ?? null,
                visitorToken: input.visitorToken,
            };
        }
    }

    const byVisitor = await getCurrencyPreferenceByVisitorToken(input.visitorToken);
    const normalizedVisitorCurrency = normalizeDisplayCurrency(byVisitor?.preferred_currency);
    if (normalizedVisitorCurrency) {
        return {
            currency: normalizedVisitorCurrency,
            source: 'visitor-token',
            updatedAt: byVisitor?.updated_at ?? null,
            visitorToken: input.visitorToken,
        };
    }

    return {
        currency: input.defaultCurrency,
        source: 'default',
        updatedAt: null,
        visitorToken: input.visitorToken,
    };
}

export async function setCurrencyPreference(input: {
    currency: DisplayCurrency;
    adminUserId?: number | null;
    visitorToken: string;
}) {
    const adminUserId = input.adminUserId ?? null;

    if (adminUserId != null) {
        await upsertCurrencyPreferenceForAdminUser({
            adminUserId,
            preferredCurrency: input.currency,
        });
    }

    await upsertCurrencyPreferenceForVisitor({
        visitorToken: input.visitorToken,
        preferredCurrency: input.currency,
    });

    return getCurrencyPreference({
        adminUserId,
        visitorToken: input.visitorToken,
        defaultCurrency: input.currency,
    });
}
