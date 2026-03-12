import { query } from '@/db/drizzle';
import type { DisplayCurrency } from '@/lib/currency';

type CurrencyPreferenceRow = {
    preferred_currency: DisplayCurrency;
    updated_at: string;
};

type DbErrorLike = {
    code?: string;
    message?: string;
};

function isCurrencyPreferenceSchemaError(error: unknown): error is DbErrorLike {
    if (!error || typeof error !== 'object') {
        return false;
    }

    const dbError = error as DbErrorLike;
    if (dbError.code === '42P01' || dbError.code === '42703') {
        return true;
    }

    if (typeof dbError.message === 'string') {
        return (
            dbError.message.includes('currency_display_preferences') &&
            dbError.message.includes('does not exist')
        );
    }

    return false;
}

export async function getCurrencyPreferenceByAdminUserId(
    adminUserId: number
): Promise<CurrencyPreferenceRow | null> {
    try {
        const { rows } = await query<CurrencyPreferenceRow>(
            `SELECT preferred_currency, updated_at
             FROM currency_display_preferences
             WHERE admin_user_id = $1
             ORDER BY updated_at DESC
             LIMIT 1`,
            [adminUserId]
        );

        return rows[0] ?? null;
    } catch (error) {
        if (isCurrencyPreferenceSchemaError(error)) {
            return null;
        }

        throw error;
    }
}

export async function getCurrencyPreferenceByVisitorToken(
    visitorToken: string
): Promise<CurrencyPreferenceRow | null> {
    try {
        const { rows } = await query<CurrencyPreferenceRow>(
            `SELECT preferred_currency, updated_at
             FROM currency_display_preferences
             WHERE visitor_token = $1
             ORDER BY updated_at DESC
             LIMIT 1`,
            [visitorToken]
        );

        return rows[0] ?? null;
    } catch (error) {
        if (isCurrencyPreferenceSchemaError(error)) {
            return null;
        }

        throw error;
    }
}

export async function upsertCurrencyPreferenceForAdminUser(input: {
    adminUserId: number;
    preferredCurrency: DisplayCurrency;
}) {
    try {
        await query(
            `INSERT INTO currency_display_preferences (
                admin_user_id,
                preferred_currency,
                created_at,
                updated_at
            ) VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (admin_user_id)
            DO UPDATE SET
                preferred_currency = EXCLUDED.preferred_currency,
                updated_at = CURRENT_TIMESTAMP`,
            [input.adminUserId, input.preferredCurrency]
        );
    } catch (error) {
        if (isCurrencyPreferenceSchemaError(error)) {
            return;
        }

        throw error;
    }
}

export async function upsertCurrencyPreferenceForVisitor(input: {
    visitorToken: string;
    preferredCurrency: DisplayCurrency;
}) {
    try {
        await query(
            `INSERT INTO currency_display_preferences (
                visitor_token,
                preferred_currency,
                created_at,
                updated_at
            ) VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (visitor_token)
            DO UPDATE SET
                preferred_currency = EXCLUDED.preferred_currency,
                updated_at = CURRENT_TIMESTAMP`,
            [input.visitorToken, input.preferredCurrency]
        );
    } catch (error) {
        if (isCurrencyPreferenceSchemaError(error)) {
            return;
        }

        throw error;
    }
}
