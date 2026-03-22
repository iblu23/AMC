import { db } from '@/db/drizzle';
import { exchangeRates } from '@/db/schema';
import { desc, eq, sql } from 'drizzle-orm';

export interface ExchangeRateRow {
    target_currency: string;
    rate_value: number;
    source: string;
    fetched_at: string;
}

export async function listExchangeRates(baseCurrency: 'PLN' = 'PLN'): Promise<ExchangeRateRow[]> {
    const rows = await db
        .select({
            target_currency: exchangeRates.targetCurrency,
            rate_value: sql<number>`${exchangeRates.rateValue}::float8`,
            source: exchangeRates.source,
            fetched_at: sql<string>`${exchangeRates.fetchedAt}::text`,
        })
        .from(exchangeRates)
        .where(eq(exchangeRates.baseCurrency, baseCurrency))
        .orderBy(desc(exchangeRates.fetchedAt));

    const uniqueByCurrency = new Map<string, ExchangeRateRow>();
    for (const row of rows) {
        if (!uniqueByCurrency.has(row.target_currency)) {
            uniqueByCurrency.set(row.target_currency, row);
        }
    }

    return Array.from(uniqueByCurrency.values());
}

export async function upsertExchangeRate(input: {
    baseCurrency?: 'PLN';
    targetCurrency: string;
    rateValue: number;
    source: string;
    updatedBy?: number | null;
}) {
    await db
        .insert(exchangeRates)
        .values({
            baseCurrency: input.baseCurrency ?? 'PLN',
            targetCurrency: input.targetCurrency,
            rateValue: String(input.rateValue),
            source: input.source,
            updatedBy: input.updatedBy ?? null,
            fetchedAt: sql`CURRENT_TIMESTAMP`,
            createdAt: sql`CURRENT_TIMESTAMP`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .onConflictDoUpdate({
            target: [exchangeRates.baseCurrency, exchangeRates.targetCurrency],
            set: {
                rateValue: String(input.rateValue),
                source: input.source,
                updatedBy: input.updatedBy ?? null,
                fetchedAt: sql`CURRENT_TIMESTAMP`,
                updatedAt: sql`CURRENT_TIMESTAMP`,
            },
        });
}
