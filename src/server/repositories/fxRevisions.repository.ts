import { db } from '@/db';
import { fxRateRevisions } from '@/db/schema';
import { sql } from 'drizzle-orm';

export interface InsertFxRevision {
    revision: string;
    effectiveDate: string;
    fetchedAt: string;
    source: string;
    rateCount: number;
    ratesHash: string;
}

export interface FxRevisionRow {
    id: number;
    revision: string;
    effectiveDate: string;
    fetchedAt: string;
    source: string;
    rateCount: number;
    ratesHash: string;
    createdAt: Date;
}

/**
 * Persist a new FX revision snapshot to durable storage.
 * Uses UPSERT to handle idempotent re-publishes of the same revision.
 */
export async function upsertFxRevision(data: InsertFxRevision): Promise<void> {
    await db
        .insert(fxRateRevisions)
        .values({
            revision: data.revision,
            effectiveDate: data.effectiveDate,
            fetchedAt: data.fetchedAt,
            source: data.source,
            rateCount: data.rateCount,
            ratesHash: data.ratesHash,
        })
        .onConflictDoUpdate({
            target: fxRateRevisions.revision,
            set: {
                fetchedAt: sql`excluded.fetched_at`,
                source: sql`excluded.source`,
                rateCount: sql`excluded.rate_count`,
                ratesHash: sql`excluded.rates_hash`,
            },
        });
}

/** Fetch the most recently created FX revision row. */
export async function getLatestFxRevision(): Promise<FxRevisionRow | null> {
    const rows = await db
        .select()
        .from(fxRateRevisions)
        .orderBy(sql`${fxRateRevisions.createdAt} DESC`)
        .limit(1);

    if (rows.length === 0) return null;

    const row = rows[0]!;
    return {
        id: row.id,
        revision: row.revision,
        effectiveDate: row.effectiveDate,
        fetchedAt: row.fetchedAt,
        source: row.source,
        rateCount: row.rateCount,
        ratesHash: row.ratesHash,
        createdAt: row.createdAt,
    };
}
