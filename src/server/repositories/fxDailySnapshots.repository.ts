import { db } from '@/db';
import { fxDailySnapshots } from '@/db/schema';
import { sql, desc, eq } from 'drizzle-orm';
import type { ExchangeRatesMap } from '@/lib/currency';

type RateSettings = {
    marginBps: number;
    roundingMode: string;
    roundingIncrement: number;
};

export interface FxDailySnapshotInsert {
    businessDate: string;
    ratesJson: ExchangeRatesMap;
    effectiveRatesJson: ExchangeRatesMap;
    settingsJson: Record<string, RateSettings>;
    source: string;
    revision: string;
    rateCount: number;
    isFallback: number;
    fetchedAt: string | null;
}

export interface FxDailySnapshotRow {
    id: number;
    businessDate: string;
    ratesJson: ExchangeRatesMap;
    effectiveRatesJson: ExchangeRatesMap;
    settingsJson: Record<string, RateSettings>;
    source: string;
    revision: string;
    rateCount: number;
    isFallback: number;
    fetchedAt: string | null;
    capturedAt: Date;
    createdAt: Date;
}

function mapRow(row: typeof fxDailySnapshots.$inferSelect): FxDailySnapshotRow {
    return {
        id: row.id,
        businessDate: row.businessDate,
        ratesJson: row.ratesJson as ExchangeRatesMap,
        effectiveRatesJson: row.effectiveRatesJson as ExchangeRatesMap,
        settingsJson: row.settingsJson as Record<string, RateSettings>,
        source: row.source,
        revision: row.revision,
        rateCount: row.rateCount,
        isFallback: row.isFallback,
        fetchedAt: row.fetchedAt ?? null,
        capturedAt: row.capturedAt,
        createdAt: row.createdAt,
    };
}

/**
 * Insert or replace the snapshot for the given business date.
 * If a row already exists for that date it is fully overwritten (force re-capture).
 */
export async function upsertFxDailySnapshot(
    data: FxDailySnapshotInsert
): Promise<FxDailySnapshotRow> {
    const rows = await db
        .insert(fxDailySnapshots)
        .values({
            businessDate: data.businessDate,
            ratesJson: data.ratesJson,
            effectiveRatesJson: data.effectiveRatesJson,
            settingsJson: data.settingsJson,
            source: data.source,
            revision: data.revision,
            rateCount: data.rateCount,
            isFallback: data.isFallback,
            fetchedAt: data.fetchedAt ?? null,
        })
        .onConflictDoUpdate({
            target: fxDailySnapshots.businessDate,
            set: {
                ratesJson: sql`excluded.rates_json`,
                effectiveRatesJson: sql`excluded.effective_rates_json`,
                settingsJson: sql`excluded.settings_json`,
                source: sql`excluded.source`,
                revision: sql`excluded.revision`,
                rateCount: sql`excluded.rate_count`,
                isFallback: sql`excluded.is_fallback`,
                fetchedAt: sql`excluded.fetched_at`,
                capturedAt: sql`NOW()`,
            },
        })
        .returning();

    return mapRow(rows[0]!);
}

/** Fetch the snapshot for a specific business date, or null if not yet taken. */
export async function getFxDailySnapshotByDate(
    businessDate: string
): Promise<FxDailySnapshotRow | null> {
    const rows = await db
        .select()
        .from(fxDailySnapshots)
        .where(eq(fxDailySnapshots.businessDate, businessDate))
        .limit(1);

    return rows.length > 0 ? mapRow(rows[0]!) : null;
}

/** Fetch the most recent snapshot regardless of date — used as fallback. */
export async function getLatestFxDailySnapshot(): Promise<FxDailySnapshotRow | null> {
    const rows = await db
        .select()
        .from(fxDailySnapshots)
        .orderBy(desc(fxDailySnapshots.businessDate))
        .limit(1);

    return rows.length > 0 ? mapRow(rows[0]!) : null;
}

/** List recent snapshots (descending by date) for admin/audit views. */
export async function listFxDailySnapshots(limit = 30): Promise<FxDailySnapshotRow[]> {
    const rows = await db
        .select()
        .from(fxDailySnapshots)
        .orderBy(desc(fxDailySnapshots.businessDate))
        .limit(limit);

    return rows.map(mapRow);
}
