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
import { Analytics } from '@vercel/analytics/next';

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
 * Parse reviews from ZnanyLekarz page text (as returned by Apify crawler).
 *
 * Actual page structure per review block:
 *   <Author first name>          ← single capitalised word (reviewer initial shown as heading)
 *   Weryfikujemy autentyczność…  ← boilerplate (several lines, always present)
 *   Wiarygodność tych opinii…    ← last boilerplate line
 *   <review content text>        ← one or more lines
 *   <DD month YYYY>              ← date line
 *   • <doctor name> • <procedure> •  ← metadata line
 */
function parseReviewsFromText(text) {
    const reviews = [];

    const BOILERPLATE_END = /Wiarygodno[sś][cć] tych opinii jest szczeg[oó]lnie wysoka/i;
    const DATE_LINE =
        /^\d{1,2}\s+(?:stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|wrze[sś]nia|pa[zź]dziernika|listopada|grudnia)\s+\d{4}$/i;
    const META_LINE = /^•/;
    const AUTHOR_LINE = /^[A-ZŁŚŻŹĆŃÓĘ][a-złśżźćńóę]{1,30}$/;

    const lines = text
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
    const n = lines.length;

    for (let i = 0; i < n; i++) {
        if (!DATE_LINE.test(lines[i])) continue;

        const dateStr = lines[i];
        const metaLine = lines[i + 1] || '';
        if (!META_LINE.test(metaLine)) continue;

        const metaParts = metaLine
            .split('•')
            .map((s) => s.trim())
            .filter(Boolean);
        const doctor = metaParts[0] || '';
        const procedure = metaParts[1] || '';

        // Scan backwards from date line to find the end of the boilerplate block
        // The content sits between the last boilerplate line and the date line
        const contentLines = [];
        let j = i - 1;

        // Collect lines going back until we hit the boilerplate end marker
        while (j >= 0) {
            if (BOILERPLATE_END.test(lines[j])) {
                j--; // skip the boilerplate end line itself
                break;
            }
            contentLines.unshift(lines[j]);
            j--;
        }

        // The author name is the first non-empty line before the boilerplate block
        // (it appears just before "Weryfikujemy autentyczność")
        let author = 'Pacjent';
        if (j >= 0 && AUTHOR_LINE.test(lines[j])) {
            author = lines[j];
        }

        // Remove any residual boilerplate that slipped in
        const cleanContent = contentLines
            .filter(
                (l) =>
                    !BOILERPLATE_END.test(l) &&
                    !/Weryfikujemy autentyczno/i.test(l) &&
                    !/Numer telefonu zweryfikowany/i.test(l) &&
                    !/Weryfikacja wizyty/i.test(l) &&
                    !/P[łl]atno[sś][cć] i wizyta/i.test(l) &&
                    !/Wiarygodno[sś][cć]/i.test(l)
            )
            .join(' ')
            .trim();

        if (cleanContent.length >= 15) {
            const extId = `zl-apify-${Buffer.from(cleanContent.slice(0, 64))
                .toString('base64')
                .replace(/[^a-zA-Z0-9]/g, '')
                .slice(0, 20)}`;
            reviews.push({
                author: author.slice(0, 120),
                content: cleanContent,
                rating: 5,
                external_id: extId,
                source: 'ZnanyLekarz',
                procedure_name: procedure || undefined,
                date: dateStr,
                doctor,
            });
        }

        i += 1; // advance past date; next iteration will skip meta line naturally
    }

    return reviews;
}

async function scrapeViaApify(profileUrl) {
    if (!APIFY_TOKEN) return null;

    console.log('🤖  Using Apify Website Content Crawler for scraping...');

    try {
        // Start the actor run
        const runResponse = await fetch(
            `https://api.apify.com/v2/acts/apify~website-content-crawler/runs?token=${APIFY_TOKEN}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    startUrls: [{ url: profileUrl }],
                    crawlerType: 'playwright:firefox',
                    maxCrawlPages: 1,
                    htmlTransformer: 'readableText',
                    saveMarkdown: false,
                    saveHtml: false,
                    maxScrollHeightPixels: 10000,
                    proxyConfiguration: { useApifyProxy: true },
                }),
            }
        );

        if (!runResponse.ok) {
            const errText = await runResponse.text().catch(() => '');
            console.warn(
                `⚠️  Apify run start returned ${runResponse.status}: ${errText.slice(0, 200)}, falling back`
            );
            return null;
        }

        const runData = await runResponse.json();
        const runId = runData.data?.id || runData.id;
        if (!runId) {
            console.warn('⚠️  Apify run response missing id, falling back');
            return null;
        }
        console.log(`📝  Apify run started: ${runId}`);

        // Poll for completion (up to 120 seconds)
        let datasetId = null;
        for (let attempt = 0; attempt < 60; attempt++) {
            await new Promise((r) => setTimeout(r, 2000));
            const statusRes = await fetch(
                `https://api.apify.com/v2/actor-runs/${runId}?token=${APIFY_TOKEN}`
            );
            if (!statusRes.ok) continue;
            const statusData = await statusRes.json();
            const status = statusData.data?.status || statusData.status;
            if (status === 'SUCCEEDED') {
                datasetId = statusData.data?.defaultDatasetId || statusData.defaultDatasetId;
                break;
            }
            if (status === 'FAILED' || status === 'ABORTED' || status === 'TIMED-OUT') {
                console.warn(`⚠️  Apify run ${status}, falling back`);
                return null;
            }
        }

        if (!datasetId) {
            console.warn('⚠️  Apify run timed out waiting for completion, falling back');
            return null;
        }

        // Fetch dataset items
        const dataRes = await fetch(
            `https://api.apify.com/v2/datasets/${datasetId}/items?token=${APIFY_TOKEN}&limit=10`
        );
        if (!dataRes.ok) {
            console.warn(`⚠️  Apify dataset fetch returned ${dataRes.status}, falling back`);
            return null;
        }
        const items = await dataRes.json();

        const reviews = [];
        for (const item of items) {
            const text = item.text || item.markdown || '';
            if (text) {
                const parsed = parseReviewsFromText(text);
                reviews.push(...parsed);
            }
        }

        console.log(`✅  Extracted ${reviews.length} reviews via Apify`);
        return reviews.length > 0 ? reviews : null;
    } catch (error) {
        console.warn(`⚠️  Apify error: ${error.message}, falling back to HTML scrape`);
        return null;
    }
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
                'Mozilla/5.0 (compatible; AMC-SyncBot/1.0; +https://artmedicalcenter.com)',
            Accept: 'text/html',
        },
    });

    if (!response.ok) {
        throw new Error(`HTTP ${response.status} fetching ${profileUrl}`);
    }

    const html = await response.text();

    // Extract JSON-LD structured data (most reliable)
    const jsonLdMatches = [
        ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi),
    ];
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
                        external_id: `zl-jsonld-${Buffer.from(r.reviewBody || '')
                            .toString('base64')
                            .slice(0, 16)}`,
                        source: 'ZnanyLekarz',
                        datePublished: r.datePublished || r.dateCreated || null,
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
    const reviewPattern =
        /data-review-id="(\d+)"[\s\S]*?class="[^"]*opinion[^"]*"[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>[\s\S]*?<span[^>]*class="[^"]*author[^"]*"[^>]*>([\s\S]*?)<\/span>/gi;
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

const POLISH_MONTHS = {
    stycznia: '01',
    lutego: '02',
    marca: '03',
    kwietnia: '04',
    maja: '05',
    czerwca: '06',
    lipca: '07',
    sierpnia: '08',
    września: '09',
    października: '10',
    listopada: '11',
    grudnia: '12',
};

/**
 * Parse a date string into an ISO YYYY-MM-DD string.
 * Handles: ISO strings, Polish "12 marca 2024", and falls back to null.
 */
function parseReviewDate(raw) {
    if (!raw) return null;
    const s = String(raw).trim();

    // Already ISO-like: YYYY-MM-DD or full ISO timestamp
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
        return s.slice(0, 10);
    }

    // Polish: "12 marca 2024" or "12 Marca 2024"
    const polishMatch = s.match(/^(\d{1,2})\s+(\S+)\s+(\d{4})$/);
    if (polishMatch) {
        const day = polishMatch[1].padStart(2, '0');
        const month = POLISH_MONTHS[polishMatch[2].toLowerCase()];
        const year = polishMatch[3];
        if (month) return `${year}-${month}-${day}`;
    }

    // Try generic Date parse as last resort
    const d = new Date(s);
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);

    return null;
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
            review_date: parseReviewDate(r.date || r.datePublished || r.reviewDate || null),
        }))
        .filter((r) => r.content.length >= 10);
}

async function main() {
    console.log('\n🔄  AMC ZnanyLekarz Review Sync');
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
    console.log('✅  Sync complete:');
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
