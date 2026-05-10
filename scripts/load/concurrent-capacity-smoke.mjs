#!/usr/bin/env node
/**
 * Lightweight concurrent load smoke test (no k6 dependency).
 * Measures HTTP status distribution for mixed document + API traffic.
 *
 * Usage:
 *   LOAD_BASE_URL=http://localhost:3000 LOAD_DURATION_SEC=45 node scripts/load/concurrent-capacity-smoke.mjs
 *
 * Env:
 *   LOAD_BASE_URL     — required, origin without trailing slash
 *   LOAD_CONCURRENCY    — parallel workers (default 30)
 *   LOAD_DURATION_SEC   — run duration (default 30)
 *   LOAD_MIN_GAP_MS     — pause between requests per worker (default 15; avoids tight loops on failures)
 */

const baseUrl = (process.env.LOAD_BASE_URL || '').replace(/\/$/, '');
const concurrency = Math.max(1, Number.parseInt(process.env.LOAD_CONCURRENCY || '30', 10));
const durationSec = Math.max(1, Number.parseInt(process.env.LOAD_DURATION_SEC || '30', 10));
const minGapMs = Math.max(0, Number.parseInt(process.env.LOAD_MIN_GAP_MS || '15', 10));

if (!baseUrl) {
    console.error('Set LOAD_BASE_URL (e.g. http://localhost:3000)');
    process.exit(1);
}

const paths = [`${baseUrl}/pl`, `${baseUrl}/api/health`, `${baseUrl}/api/news`];

const statusHistogram = new Map();
let total = 0;
const abortAt = Date.now() + durationSec * 1000;

function bump(status) {
    statusHistogram.set(status, (statusHistogram.get(status) ?? 0) + 1);
    total += 1;
}

async function worker() {
    while (Date.now() < abortAt) {
        const path = paths[Math.floor(Math.random() * paths.length)];
        try {
            const res = await fetch(path, {
                headers: { Accept: path.includes('/api/') ? 'application/json' : 'text/html' },
            });
            bump(res.status);
        } catch {
            bump('network_error');
        }
        if (minGapMs > 0) {
            await new Promise((r) => setTimeout(r, minGapMs));
        }
    }
}

const workers = Array.from({ length: concurrency }, () => worker());
await Promise.all(workers);

const rate429 = ((statusHistogram.get(429) ?? 0) / Math.max(1, total)) * 100;

console.log(JSON.stringify({
    bindingLimiterProbe: 'mixed_document_and_api',
    baseUrl,
    concurrency,
    durationSec,
    minGapMs,
    totalRequests: total,
    statusHistogram: Object.fromEntries(statusHistogram),
    pct429: Number(rate429.toFixed(3)),
    note: 'Interpret with WAF_MODE and Upstash; elevated 429 indicates rate-limit layer binding before DB.',
}, null, 2));
