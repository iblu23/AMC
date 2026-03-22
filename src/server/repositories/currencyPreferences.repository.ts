import { db } from '@/db/drizzle';
import { currencyDisplayPreferences } from '@/db/schema';
import { desc, eq, sql } from 'drizzle-orm';
import type { DisplayCurrency } from '@/lib/currency';

type CurrencyPreferenceRow = {
    preferred_currency: DisplayCurrency;
    updated_at: string;
};

export async function getCurrencyPreferenceByAdminUserId(
    adminUserId: number
): Promise<CurrencyPreferenceRow | null> {
    const rows = await db
        .select({
            preferred_currency: sql<DisplayCurrency>`${currencyDisplayPreferences.preferredCurrency}`,
            updated_at: sql<string>`${currencyDisplayPreferences.updatedAt}::text`,
        })
        .from(currencyDisplayPreferences)
        .where(eq(currencyDisplayPreferences.adminUserId, adminUserId))
        .orderBy(desc(currencyDisplayPreferences.updatedAt))
        .limit(1);

    return rows[0] ?? null;
}

export async function getCurrencyPreferenceByVisitorToken(
    visitorToken: string
): Promise<CurrencyPreferenceRow | null> {
    const rows = await db
        .select({
            preferred_currency: sql<DisplayCurrency>`${currencyDisplayPreferences.preferredCurrency}`,
            updated_at: sql<string>`${currencyDisplayPreferences.updatedAt}::text`,
        })
        .from(currencyDisplayPreferences)
        .where(eq(currencyDisplayPreferences.visitorToken, visitorToken))
        .orderBy(desc(currencyDisplayPreferences.updatedAt))
        .limit(1);

    return rows[0] ?? null;
}

export async function upsertCurrencyPreferenceForAdminUser(input: {
    adminUserId: number;
    preferredCurrency: DisplayCurrency;
}) {
    await db
        .insert(currencyDisplayPreferences)
        .values({
            adminUserId: input.adminUserId,
            preferredCurrency: input.preferredCurrency,
            createdAt: sql`CURRENT_TIMESTAMP`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .onConflictDoUpdate({
            target: currencyDisplayPreferences.adminUserId,
            set: {
                preferredCurrency: input.preferredCurrency,
                updatedAt: sql`CURRENT_TIMESTAMP`,
            },
        });
}

export async function upsertCurrencyPreferenceForVisitor(input: {
    visitorToken: string;
    preferredCurrency: DisplayCurrency;
}) {
    await db
        .insert(currencyDisplayPreferences)
        .values({
            visitorToken: input.visitorToken,
            preferredCurrency: input.preferredCurrency,
            createdAt: sql`CURRENT_TIMESTAMP`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .onConflictDoUpdate({
            target: currencyDisplayPreferences.visitorToken,
            set: {
                preferredCurrency: input.preferredCurrency,
                updatedAt: sql`CURRENT_TIMESTAMP`,
            },
        });
}
