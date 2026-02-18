#!/usr/bin/env node
/**
 * ZnanyLekarz Review Sync Script with Scraped Data
 *
 * Uses the scraped review data from Apify and POSTs them to
 * the AMC testimonials sync endpoint.
 *
 * Usage:
 *   node sync-znany-lekarz-scraped.js [--dry-run]
 *
 * Environment variables:
 *   ADMIN_TOKEN   — JWT token for the admin API (required)
 *   API_URL       — Base API URL (default: http://localhost:3001/api)
 */

import { parseArgs } from 'node:util';
import { readFileSync } from 'node:fs';

const {
    values: { 'dry-run': dryRun },
} = parseArgs({
    options: {
        'dry-run': { type: 'boolean', default: false },
    },
    strict: false,
});

const API_URL = process.env.API_URL || 'http://localhost:3001/api';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

if (!ADMIN_TOKEN) {
    console.error('❌  ADMIN_TOKEN env var is required');
    process.exit(1);
}

// Load scraped data from JSON file
const scrapedData = JSON.parse(readFileSync('znany-lekarz-reviews.json', 'utf8'));

/**
 * Normalise raw scraped items into the sync payload format.
 */
function normalise(rawItems) {
    return rawItems
        .filter((r) => r.content || r.reviewBody || r.text || r.description)
        .map((r, i) => ({
            author: (r.author || r.authorName || r.reviewer || 'Pacjent').trim().slice(0, 120),
            content: (r.content || r.reviewBody || r.text || r.description || '').trim(),
            rating: Math.min(5, Math.max(1, Math.round(Number(r.rating || r.ratingValue || 5)))),
            source: 'ZnanyLekarz',
            external_id: r.external_id || r.id ? `zl-${r.id || i}` : `zl-hash-${i}`,
            procedure_name: (r.procedure || r.procedure_name || r.specialization || '').trim() || undefined,
        }))
        .filter((r) => r.content.length >= 10);
}

async function main() {
    console.log(`\n🔄  AMC ZnanyLekarz Review Sync (Scraped Data)`);
    console.log(`   Profile: https://www.znanylekarz.pl/placowki/amc-art-medical-center`);
    console.log(`   API:     ${API_URL}`);
    console.log(`   Mode:    ${dryRun ? 'DRY RUN' : 'LIVE'}\n`);

    const reviews = normalise(scrapedData);
    console.log(`📋  Normalised ${reviews.length} reviews for sync\n`);

    if (reviews.length === 0) {
        console.log('ℹ️  No reviews to sync. Exiting.');
        return;
    }

    if (dryRun) {
        console.log('DRY RUN — first 3 reviews:');
        reviews.slice(0, 3).forEach((r, i) => {
            console.log(`  [${i + 1}] ${r.author} (${r.rating}★) — ${r.content.slice(0, 80)}...`);
        });
        console.log(`\n✅  Dry run complete. ${reviews.length} reviews would be synced.`);
        return;
    }

    const response = await fetch(`${API_URL}/testimonials/sync`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ADMIN_TOKEN}`,
            'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ reviews }),
    });

    if (!response.ok) {
        const text = await response.text();
        console.error(`❌  Sync API error ${response.status}: ${text}`);
        process.exit(1);
    }

    const result = await response.json();
    if (!result.success) {
        console.error('❌  Sync failed:', result.error);
        process.exit(1);
    }

    const { inserted, skipped, errors } = result.data;
    console.log(`✅  Sync complete:`);
    console.log(`   ✔ Inserted: ${inserted}`);
    console.log(`   ⏭ Skipped:  ${skipped} (duplicates)`);
    if (errors.length > 0) {
        console.log(`   ✖ Errors:   ${errors.length}`);
        errors.forEach((e) => console.log(`     - ${e.external_id}: ${e.error}`));
    }
}

main().catch((err) => {
    console.error('❌  Fatal error:', err.message);
    process.exit(1);
});
