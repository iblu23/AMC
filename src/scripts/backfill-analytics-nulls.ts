/**
 * Backfill Analytics Null Fields
 *
 * Idempotent script to fill historical null values in site_visit_events
 * with safe defaults derived from existing data.
 *
 * Run with: DOTENV_CONFIG_PATH=.env.local npx tsx src/scripts/backfill-analytics-nulls.ts
 */

import 'dotenv/config';
import { pool } from '../db/drizzle';

interface BackfillResult {
    field: string;
    rowsUpdated: number;
}

async function backfill(description: string, sql: string): Promise<BackfillResult> {
    const result = await pool.query(sql);
    const rowsUpdated = result.rowCount ?? 0;
    if (rowsUpdated > 0) {
        console.log(`  [UPDATED] ${description}: ${rowsUpdated} rows`);
    } else {
        console.log(`  [SKIP]    ${description}: 0 rows (already complete)`);
    }
    return { field: description, rowsUpdated };
}

async function main() {
    console.log('=== BACKFILL ANALYTICS NULL FIELDS ===\n');

    const results: BackfillResult[] = [];

    try {
        // Verify table exists
        const tableCheck = await pool.query(`
            SELECT COUNT(*) as cnt FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'site_visit_events'
        `);
        if (parseInt(tableCheck.rows[0].cnt) === 0) {
            console.log('site_visit_events table does not exist. Nothing to backfill.');
            process.exit(0);
        }

        const countBefore = await pool.query(`
            SELECT COUNT(*) as total,
                COUNT(*) - COUNT(full_path) as null_full_path,
                COUNT(*) - COUNT(referrer_domain) as null_ref_domain,
                COUNT(*) - COUNT(utm_source) as null_utm_source,
                COUNT(*) - COUNT(utm_medium) as null_utm_medium,
                COUNT(*) - COUNT(utm_campaign) as null_utm_campaign,
                COUNT(*) - COUNT(landing_path) as null_landing_path,
                COUNT(*) - COUNT(language) as null_language,
                COUNT(*) - COUNT(timezone) as null_timezone
            FROM site_visit_events
        `);
        console.log('Before backfill:', JSON.stringify(countBefore.rows[0], null, 2), '\n');

        // 1. full_path: derive from path
        results.push(
            await backfill(
                'full_path <- path',
                'UPDATE site_visit_events SET full_path = path WHERE full_path IS NULL'
            )
        );

        // 2. referrer_domain: default to 'direct'
        results.push(
            await backfill(
                "referrer_domain <- 'direct'",
                "UPDATE site_visit_events SET referrer_domain = 'direct' WHERE referrer_domain IS NULL"
            )
        );

        // 3. utm_source: default to 'direct'
        results.push(
            await backfill(
                "utm_source <- 'direct'",
                "UPDATE site_visit_events SET utm_source = 'direct' WHERE utm_source IS NULL"
            )
        );

        // 4. utm_medium: derive from traffic_source
        results.push(
            await backfill(
                'utm_medium <- traffic_source mapping',
                `UPDATE site_visit_events SET utm_medium = CASE 
                    WHEN traffic_source = 'organic' THEN 'organic'
                    WHEN traffic_source = 'social' THEN 'social'
                    WHEN traffic_source = 'referral' THEN 'referral'
                    WHEN traffic_source = 'paid' THEN 'cpc'
                    ELSE '(none)'
                END WHERE utm_medium IS NULL`
            )
        );

        // 5. utm_campaign: default to '(none)'
        results.push(
            await backfill(
                "utm_campaign <- '(none)'",
                "UPDATE site_visit_events SET utm_campaign = '(none)' WHERE utm_campaign IS NULL"
            )
        );

        // 6. landing_path: use path from the earliest event in the same session
        results.push(
            await backfill(
                'landing_path <- first event path per session',
                `UPDATE site_visit_events e
                SET landing_path = sub.path
                FROM (
                    SELECT DISTINCT ON (session_id) session_id, path
                    FROM site_visit_events
                    ORDER BY session_id, id ASC
                ) sub
                WHERE e.session_id = sub.session_id AND e.landing_path IS NULL`
            )
        );

        // 7. language: default to 'unknown'
        results.push(
            await backfill(
                "language <- 'unknown'",
                "UPDATE site_visit_events SET language = 'unknown' WHERE language IS NULL"
            )
        );

        // 8. timezone: default to 'unknown'
        results.push(
            await backfill(
                "timezone <- 'unknown'",
                "UPDATE site_visit_events SET timezone = 'unknown' WHERE timezone IS NULL"
            )
        );

        // 9. Fix URL-encoded city values
        results.push(
            await backfill(
                'city: decode URL-encoded values',
                `UPDATE site_visit_events 
                SET city = REPLACE(REPLACE(REPLACE(city, '%20', ' '), '%C3%B3', 'ó'), '%C5%82', 'ł')
                WHERE city LIKE '%\\%%'`
            )
        );

        console.log('\n--- SUMMARY ---');
        const totalUpdated = results.reduce((sum, r) => sum + r.rowsUpdated, 0);
        console.log(`Total rows updated across all fields: ${totalUpdated}`);

        const countAfter = await pool.query(`
            SELECT COUNT(*) as total,
                COUNT(*) - COUNT(full_path) as null_full_path,
                COUNT(*) - COUNT(referrer_domain) as null_ref_domain,
                COUNT(*) - COUNT(utm_source) as null_utm_source,
                COUNT(*) - COUNT(utm_medium) as null_utm_medium,
                COUNT(*) - COUNT(utm_campaign) as null_utm_campaign,
                COUNT(*) - COUNT(landing_path) as null_landing_path,
                COUNT(*) - COUNT(language) as null_language,
                COUNT(*) - COUNT(timezone) as null_timezone
            FROM site_visit_events
        `);
        console.log('\nAfter backfill:', JSON.stringify(countAfter.rows[0], null, 2));

        console.log('\n=== BACKFILL COMPLETE ===');
    } catch (error) {
        console.error('Error during backfill:', error);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

main();
