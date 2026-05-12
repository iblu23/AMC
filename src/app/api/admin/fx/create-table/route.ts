import { NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { sql } from 'drizzle-orm';
import { log } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
    try {
        await db.execute(sql`
            CREATE TABLE IF NOT EXISTS "fx_daily_snapshots" (
                "id" SERIAL PRIMARY KEY,
                "business_date" TEXT NOT NULL UNIQUE,
                "rates_json" JSON NOT NULL,
                "effective_rates_json" JSON NOT NULL,
                "settings_json" JSON NOT NULL,
                "source" TEXT NOT NULL DEFAULT 'NBP',
                "revision" TEXT NOT NULL,
                "rate_count" INTEGER NOT NULL DEFAULT 0,
                "is_fallback" INTEGER NOT NULL DEFAULT 0,
                "fetched_at" TEXT,
                "captured_at" TIMESTAMP NOT NULL DEFAULT NOW(),
                "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
            )
        `);

        await db.execute(sql`
            CREATE INDEX IF NOT EXISTS "fx_daily_snapshots_business_date_idx"
            ON "fx_daily_snapshots" USING btree ("business_date" DESC)
        `);

        await db.execute(sql`
            CREATE INDEX IF NOT EXISTS "fx_daily_snapshots_captured_at_idx"
            ON "fx_daily_snapshots" USING btree ("captured_at" DESC)
        `);

        log.info('fx_daily_snapshots:table_created');

        return NextResponse.json({ success: true, message: 'Table created' });
    } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        log.error('fx_daily_snapshots:create_failed', { error: errorMsg });
        return NextResponse.json({ success: false, error: errorMsg }, { status: 500 });
    }
}
