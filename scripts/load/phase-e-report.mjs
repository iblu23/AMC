#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const summaryPath = process.argv[2] || 'phase-e-k6-summary.json';
const outputPath = process.argv[3] || 'ai-docs/concurrency-phase-e-report.md';

if (!fs.existsSync(summaryPath)) {
    console.error(`Summary file not found: ${summaryPath}`);
    process.exit(1);
}

const raw = fs.readFileSync(summaryPath, 'utf8');
const data = JSON.parse(raw);

function metric(name, fallback = 0) {
    return data?.metrics?.[name]?.values ?? fallback;
}

const duration = metric('http_req_duration', {});
const rateLimited = metric('rate_limited_ratio', {});
const wafLimited = metric('waf_rate_limited_ratio', {});
const readyUnavailable = metric('ready_unavailable_ratio', {});
const dbAcquire = metric('db_acquisition_p95_ms', {});
const dbWait = metric('db_pool_waiting_count', {});
const sseProbeFailures = metric('sse_probe_failures', {});

const bottlenecks = [];
if ((duration['p(95)'] ?? 0) > 350) bottlenecks.push('API latency exceeds p95 target');
if ((duration['p(99)'] ?? 0) > 900) bottlenecks.push('Tail latency exceeds p99 target');
if ((rateLimited.rate ?? 0) > 0.01) bottlenecks.push('429 ratio exceeds legitimate-user budget');
if ((wafLimited.rate ?? 0) > 0.005) bottlenecks.push('WAF throttling likely impacting normal usage');
if ((dbAcquire['p(95)'] ?? 0) > 350) bottlenecks.push('DB acquisition pressure rising');
if ((dbWait['p(95)'] ?? 0) > 3) bottlenecks.push('Pool waiting suggests saturation risk');
if ((sseProbeFailures.rate ?? 0) > 0.01) bottlenecks.push('SSE connection reliability degraded');
if ((readyUnavailable.rate ?? 0) > 0.01) bottlenecks.push('Readiness instability detected under load');

const safeOperatingRange = [];
safeOperatingRange.push(
    `- API p95 ${Number(duration['p(95)'] ?? 0).toFixed(2)}ms (target < 350ms)`,
    `- API p99 ${Number(duration['p(99)'] ?? 0).toFixed(2)}ms (target < 900ms)`,
    `- 429 ratio ${(Number(rateLimited.rate ?? 0) * 100).toFixed(3)}% (target < 1%)`,
    `- DB acquisition p95 ${Number(dbAcquire['p(95)'] ?? 0).toFixed(2)}ms (target < 350ms)`,
    `- DB pool waiting p95 ${Number(dbWait['p(95)'] ?? 0).toFixed(2)} (target < 3)`
);

const report = `# Phase E Bottleneck Analysis Report

Generated from \`${path.basename(summaryPath)}\`.

## Summary

- Overall status: ${bottlenecks.length === 0 ? 'healthy' : 'needs tuning'}
- Key bottlenecks detected: ${bottlenecks.length}

${bottlenecks.length ? bottlenecks.map((line) => `- ${line}`).join('\n') : '- No critical bottlenecks detected in this run.'}

## Safe Operating Range (Observed)

${safeOperatingRange.join('\n')}

## Recommended Tuning Roadmap

- **DB:** keep Neon pooler, tune query hot paths before increasing pool size; monitor acquisition p95 and waiting count.
- **Middleware:** prefer endpoint-specific burst tuning over global increases; keep 429 attribution by layer.
- **WAF:** maintain monitor/enforce strategy via staged thresholds; investigate high WAF-limited ratios before changes.
- **SSE:** preserve reconnect backoff and coalesced refresh; investigate probe failures by browser family.
- **Browser runtime:** watch hydration and UI stall telemetry by browser family to detect parity regressions.
`;

fs.writeFileSync(outputPath, report, 'utf8');
console.log(`Wrote ${outputPath}`);
