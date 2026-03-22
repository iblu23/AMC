import { db } from '@/db/drizzle';
import { exchangeRateAuditLog, exchangeRateSettings, exchangeRates } from '@/db/schema';
import { and, desc, eq, sql } from 'drizzle-orm';

export type ExchangeRateSettingTarget = string;
export type ExchangeRateRoundingMode = 'HALF_UP' | 'UP' | 'DOWN';

export interface ExchangeRateSettingRow {
    target_currency: ExchangeRateSettingTarget;
    margin_bps: number;
    rounding_mode: ExchangeRateRoundingMode;
    rounding_increment: number;
    is_active: number;
    updated_by: number | null;
    updated_at: string;
}

export interface ExchangeRateWithMarginRow {
    target_currency: ExchangeRateSettingTarget;
    rate_value: number;
    source: string;
    fetched_at: string;
    margin_bps: number;
    rounding_mode: ExchangeRateRoundingMode;
    rounding_increment: number;
}

export async function listExchangeRateSettings(baseCurrency: 'PLN' = 'PLN') {
    const rows = await db
        .select({
            target_currency: exchangeRateSettings.targetCurrency,
            margin_bps: exchangeRateSettings.marginBps,
            rounding_mode: sql<ExchangeRateRoundingMode>`${exchangeRateSettings.roundingMode}`,
            rounding_increment: sql<number>`${exchangeRateSettings.roundingIncrement}::float8`,
            is_active: exchangeRateSettings.isActive,
            updated_by: exchangeRateSettings.updatedBy,
            updated_at: sql<string>`${exchangeRateSettings.updatedAt}::text`,
        })
        .from(exchangeRateSettings)
        .where(eq(exchangeRateSettings.baseCurrency, baseCurrency))
        .orderBy(exchangeRateSettings.targetCurrency);

    return rows;
}

export async function listExchangeRatesWithSettings(baseCurrency: 'PLN' = 'PLN') {
    const rows = await db
        .select({
            target_currency: exchangeRates.targetCurrency,
            rate_value: sql<number>`${exchangeRates.rateValue}::float8`,
            source: exchangeRates.source,
            fetched_at: sql<string>`${exchangeRates.fetchedAt}::text`,
            margin_bps: sql<number>`COALESCE(${exchangeRateSettings.marginBps}, 0)`,
            rounding_mode: sql<ExchangeRateRoundingMode>`COALESCE(${exchangeRateSettings.roundingMode}, 'HALF_UP')`,
            rounding_increment: sql<number>`COALESCE(${exchangeRateSettings.roundingIncrement}, 0.01)::float8`,
        })
        .from(exchangeRates)
        .leftJoin(
            exchangeRateSettings,
            and(
                eq(exchangeRateSettings.baseCurrency, exchangeRates.baseCurrency),
                eq(exchangeRateSettings.targetCurrency, exchangeRates.targetCurrency),
                eq(exchangeRateSettings.isActive, 1)
            )
        )
        .where(eq(exchangeRates.baseCurrency, baseCurrency))
        .orderBy(desc(exchangeRates.fetchedAt));

    const uniqueByCurrency = new Map<string, ExchangeRateWithMarginRow>();
    for (const row of rows) {
        if (!uniqueByCurrency.has(row.target_currency)) {
            uniqueByCurrency.set(row.target_currency, row);
        }
    }

    return Array.from(uniqueByCurrency.values());
}

export async function upsertExchangeRateSetting(input: {
    targetCurrency: ExchangeRateSettingTarget;
    marginBps: number;
    roundingMode: ExchangeRateRoundingMode;
    roundingIncrement: number;
    updatedBy?: number | null;
}) {
    await db
        .insert(exchangeRateSettings)
        .values({
            baseCurrency: 'PLN',
            targetCurrency: input.targetCurrency,
            marginBps: input.marginBps,
            roundingMode: input.roundingMode,
            roundingIncrement: String(input.roundingIncrement),
            isActive: 1,
            updatedBy: input.updatedBy ?? null,
            createdAt: sql`CURRENT_TIMESTAMP`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .onConflictDoUpdate({
            target: [exchangeRateSettings.baseCurrency, exchangeRateSettings.targetCurrency],
            set: {
                marginBps: input.marginBps,
                roundingMode: input.roundingMode,
                roundingIncrement: String(input.roundingIncrement),
                isActive: 1,
                updatedBy: input.updatedBy ?? null,
                updatedAt: sql`CURRENT_TIMESTAMP`,
            },
        });
}

export async function insertExchangeRateAuditLog(input: {
    targetCurrency: ExchangeRateSettingTarget;
    previousRate?: number | null;
    nextRate?: number | null;
    previousMarginBps?: number | null;
    nextMarginBps?: number | null;
    source: string;
    reason?: string | null;
    updatedBy?: number | null;
}) {
    await db.insert(exchangeRateAuditLog).values({
        baseCurrency: 'PLN',
        targetCurrency: input.targetCurrency,
        previousRate: input.previousRate == null ? null : String(input.previousRate),
        nextRate: input.nextRate == null ? null : String(input.nextRate),
        previousMarginBps: input.previousMarginBps ?? null,
        nextMarginBps: input.nextMarginBps ?? null,
        source: input.source,
        reason: input.reason ?? null,
        updatedBy: input.updatedBy ?? null,
        createdAt: sql`CURRENT_TIMESTAMP`,
    });
}
