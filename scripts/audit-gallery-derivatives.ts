#!/usr/bin/env tsx

import { config } from 'dotenv';

config({ path: '.env.local' });
config();

type DrizzleModule = typeof import('../src/db/drizzle');

type MissingDerivativeRow = {
    id: number;
    section_key: string;
    original_name: string | null;
    url: string | null;
    thumbnail_url: string | null;
    webp_url: string | null;
    avif_url: string | null;
    width: number | null;
    height: number | null;
    created_at: string;
};

type SummaryRow = {
    total: string;
    missing_thumbnail: string;
    missing_webp: string;
    missing_avif: string;
    missing_any_derivative: string;
};

let query: DrizzleModule['query'];

async function initDbContext(): Promise<void> {
    const drizzleModule = await import('../src/db/drizzle');
    query = drizzleModule.query;
}

function printSummary(summary: SummaryRow): void {
    const total = Number(summary.total);
    const missingThumbnail = Number(summary.missing_thumbnail);
    const missingWebp = Number(summary.missing_webp);
    const missingAvif = Number(summary.missing_avif);
    const missingAny = Number(summary.missing_any_derivative);

    console.log('Gallery derivative audit');
    console.log('------------------------');
    console.log(`Total photos: ${total}`);
    console.log(`Missing thumbnail_url: ${missingThumbnail}`);
    console.log(`Missing webp_url: ${missingWebp}`);
    console.log(`Missing avif_url: ${missingAvif}`);
    console.log(`Missing any derivative field: ${missingAny}`);
}

function printRows(rows: MissingDerivativeRow[]): void {
    if (rows.length === 0) {
        console.log('\nNo rows missing derivative fields.');
        return;
    }

    console.log('\nExamples missing derivatives (up to 50):');
    for (const row of rows) {
        const issues: string[] = [];
        if (!row.thumbnail_url) issues.push('thumbnail_url');
        if (!row.webp_url) issues.push('webp_url');
        if (!row.avif_url) issues.push('avif_url');
        console.log(
            `- #${row.id} [${row.section_key}] ${row.original_name ?? '(no original_name)'} | missing: ${issues.join(', ')}`
        );
    }
}

async function runAudit(): Promise<void> {
    await initDbContext();

    const summaryResult = await query<SummaryRow>(`
        SELECT
            COUNT(*)::text AS total,
            COUNT(*) FILTER (WHERE thumbnail_url IS NULL OR btrim(thumbnail_url) = '')::text AS missing_thumbnail,
            COUNT(*) FILTER (WHERE webp_url IS NULL OR btrim(webp_url) = '')::text AS missing_webp,
            COUNT(*) FILTER (WHERE avif_url IS NULL OR btrim(avif_url) = '')::text AS missing_avif,
            COUNT(*) FILTER (
                WHERE (thumbnail_url IS NULL OR btrim(thumbnail_url) = '')
                   OR (webp_url IS NULL OR btrim(webp_url) = '')
                   OR (avif_url IS NULL OR btrim(avif_url) = '')
            )::text AS missing_any_derivative
        FROM gallery_section_photos
    `);

    const rowsResult = await query<MissingDerivativeRow>(`
        SELECT
            id,
            section_key,
            original_name,
            url,
            thumbnail_url,
            webp_url,
            avif_url,
            width,
            height,
            created_at::text
        FROM gallery_section_photos
        WHERE (thumbnail_url IS NULL OR btrim(thumbnail_url) = '')
           OR (webp_url IS NULL OR btrim(webp_url) = '')
           OR (avif_url IS NULL OR btrim(avif_url) = '')
        ORDER BY created_at DESC
        LIMIT 50
    `);

    const summary = summaryResult.rows[0];
    if (!summary) {
        console.log('No gallery rows found.');
        return;
    }

    printSummary(summary);
    printRows(rowsResult.rows);
}

void runAudit().catch((error) => {
    console.error('Failed to audit gallery derivatives.');
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
