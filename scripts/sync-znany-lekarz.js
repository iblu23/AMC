#!/usr/bin/env node
/**
 * ZnanyLekarz Review Sync Script
 *
 * Fetches reviews from a ZnanyLekarz profile page and POSTs them to
 * the AMC testimonials sync endpoint.
 *
 * Usage:
 *   node scripts/sync-znany-lekarz.js [--dry-run] [--url <profile-url>]
 *
 * Environment variables:
 *   ADMIN_TOKEN   — JWT token for the admin API (required)
 *   API_URL       — Base API URL (default: http://localhost:3001/api)
 *   ZL_PROFILE_URL — ZnanyLekarz profile URL to scrape
 *
 * The script uses only built-in Node.js fetch (Node 18+).
 * For scraping it calls the Apify ZnanyLekarz actor if APIFY_TOKEN is set,
 * otherwise it falls back to a simple HTML fetch + regex parse.
 */

import { parseArgs } from 'node:util';

const {
    values: { 'dry-run': dryRun, url: cliUrl },
} = parseArgs({
    options: {
        'dry-run': { type: 'boolean', default: false },
        url: { type: 'string' },
    },
    strict: false,
});

const API_URL = process.env.API_URL || 'http://localhost:3001/api';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;
const ZL_URL =
    cliUrl ||
    process.env.ZL_PROFILE_URL ||
    'https://www.znanylekarz.pl/placowki/amc-art-medical-center';
const APIFY_TOKEN = process.env.APIFY_TOKEN;

if (!ADMIN_TOKEN) {
    console.error('❌  ADMIN_TOKEN env var is required');
    process.exit(1);
}

/**
 * Attempt to scrape reviews via Apify ZnanyLekarz actor.
 * Returns array of raw review objects or null if Apify is not configured.
 */
async function scrapeViaApify(profileUrl) {
    if (!APIFY_TOKEN) return null;

    console.log('🤖  Using Apify actor for scraping...');
    const actorId = 'drobnikj~known-doctor-scraper';
    const runUrl = `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items?token=${APIFY_TOKEN}`;

    const response = await fetch(runUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            startUrls: [{ url: profileUrl }],
            maxReviews: 200,
        }),
    });

    if (!response.ok) {
        console.warn(`⚠️  Apify returned ${response.status}, falling back to HTML scrape`);
        return null;
    }

    const items = await response.json();
    return items;
}

/**
 * Fallback: fetch the ZnanyLekarz page HTML and extract reviews with regex.
 * This is a best-effort approach — ZnanyLekarz may block or change markup.
 */
async function scrapeViaHtml(profileUrl) {
    console.log('🌐  Fetching ZnanyLekarz page HTML...');
    const response = await fetch(profileUrl, {
        headers: {
            'User-Agent':
                'Mozilla/5.0 (compatible; AMC-SyncBot/1.0; +https://artmedicalcenter.pl)',
            Accept: 'text/html',
        },
    });

    if (!response.ok) {
        throw new Error(`HTTP ${response.status} fetching ${profileUrl}`);
    }

    const html = await response.text();

    // Extract JSON-LD structured data (most reliable)
    const jsonLdMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    const reviews = [];

    for (const match of jsonLdMatches) {
        try {
            const data = JSON.parse(match[1]);
            const reviewList = data['@type'] === 'Review' ? [data] : data.review || [];
            for (const r of reviewList) {
                if (r.reviewBody || r.description) {
                    reviews.push({
                        author: r.author?.name || r.author || 'Pacjent',
                        content: r.reviewBody || r.description,
                        rating: Math.round(r.reviewRating?.ratingValue || 5),
                        external_id: `zl-jsonld-${Buffer.from(r.reviewBody || '').toString('base64').slice(0, 16)}`,
                        source: 'ZnanyLekarz',
                    });
                }
            }
        } catch {
            // skip malformed JSON-LD
        }
    }

    if (reviews.length > 0) {
        console.log(`✅  Extracted ${reviews.length} reviews from JSON-LD`);
        return reviews;
    }

    // Fallback: look for data-review-id attributes in HTML
    const reviewPattern = /data-review-id="(\d+)"[\s\S]*?class="[^"]*opinion[^"]*"[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>[\s\S]*?<span[^>]*class="[^"]*author[^"]*"[^>]*>([\s\S]*?)<\/span>/gi;
    let m;
    while ((m = reviewPattern.exec(html)) !== null) {
        reviews.push({
            author: m[3].replace(/<[^>]+>/g, '').trim() || 'Pacjent',
            content: m[2].replace(/<[^>]+>/g, '').trim(),
            rating: 5,
            external_id: `zl-${m[1]}`,
            source: 'ZnanyLekarz',
        });
    }

    console.log(`✅  Extracted ${reviews.length} reviews via HTML pattern`);
    return reviews;
}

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
            procedure_name: (r.procedure || r.specialization || '').trim() || undefined,
        }))
        .filter((r) => r.content.length >= 10);
}

async function main() {
    console.log(`\n🔄  AMC ZnanyLekarz Review Sync`);
    console.log(`   Profile: ${ZL_URL}`);
    console.log(`   API:     ${API_URL}`);
    console.log(`   Mode:    ${dryRun ? 'DRY RUN' : 'LIVE'}\n`);

    let rawItems = await scrapeViaApify(ZL_URL);
    if (!rawItems) {
        rawItems = await scrapeViaHtml(ZL_URL);
    }

    const reviews = normalise(rawItems);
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
