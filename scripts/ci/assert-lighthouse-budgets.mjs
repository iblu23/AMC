#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
    const args = {};
    for (let i = 2; i < argv.length; i += 1) {
        const token = argv[i];
        if (!token.startsWith('--')) continue;
        const key = token.slice(2);
        const value = argv[i + 1];
        args[key] = value;
        i += 1;
    }
    return args;
}

const args = parseArgs(process.argv);
const dir = args.dir || '.lighthouseci';
const route = args.route || '/';
const formFactor = args.formFactor || 'desktop';
const lcpBudget = Number(args.lcp || 2000);
const inpBudget = Number(args.inp || 150);
const clsBudget = Number(args.cls || 0.05);
const ttfbBudget = Number(args.ttfb || 800);
const fcpBudget = Number(args.fcp || 1200);
const tbtBudget = Number(args.tbt || 150);

const manifestPath = path.join(dir, 'manifest.json');
if (!fs.existsSync(manifestPath)) {
    console.error(`Lighthouse manifest not found at ${manifestPath}`);
    process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (!Array.isArray(manifest) || manifest.length === 0) {
    console.error('Lighthouse manifest has no runs.');
    process.exit(1);
}

let lhr = null;
for (const run of manifest) {
    const lhrPath = run.jsonPath ? path.resolve(run.jsonPath) : null;
    if (!lhrPath || !fs.existsSync(lhrPath)) {
        continue;
    }

    const candidate = JSON.parse(fs.readFileSync(lhrPath, 'utf8'));
    const candidatePath = candidate.finalDisplayedUrl
        ? new URL(candidate.finalDisplayedUrl).pathname
        : '/';
    const candidateFormFactor = candidate.configSettings?.emulatedFormFactor || 'desktop';

    if (candidatePath === route && candidateFormFactor === formFactor) {
        lhr = candidate;
        break;
    }
}

if (!lhr) {
    console.error(
        `Unable to resolve Lighthouse LHR JSON file for route ${route} and formFactor ${formFactor}.`
    );
    process.exit(1);
}
const audits = lhr.audits || {};

const lcpMs = Number(audits['largest-contentful-paint']?.numericValue ?? Number.NaN);
const inpMs = Number(audits['interaction-to-next-paint']?.numericValue ?? Number.NaN);
const cls = Number(audits['cumulative-layout-shift']?.numericValue ?? Number.NaN);
const ttfbMs = Number(audits['server-response-time']?.numericValue ?? Number.NaN);
const fcpMs = Number(audits['first-contentful-paint']?.numericValue ?? Number.NaN);
const tbtMs = Number(audits['total-blocking-time']?.numericValue ?? Number.NaN);

const failures = [];

if (!Number.isFinite(lcpMs) || lcpMs > lcpBudget) {
    failures.push(`LCP ${Number.isFinite(lcpMs) ? lcpMs.toFixed(1) : 'n/a'}ms > ${lcpBudget}ms`);
}

if (!Number.isFinite(inpMs) || inpMs > inpBudget) {
    failures.push(`INP ${Number.isFinite(inpMs) ? inpMs.toFixed(1) : 'n/a'}ms > ${inpBudget}ms`);
}

if (!Number.isFinite(cls) || cls > clsBudget) {
    failures.push(`CLS ${Number.isFinite(cls) ? cls.toFixed(4) : 'n/a'} > ${clsBudget}`);
}

if (!Number.isFinite(ttfbMs) || ttfbMs > ttfbBudget) {
    failures.push(
        `TTFB ${Number.isFinite(ttfbMs) ? ttfbMs.toFixed(1) : 'n/a'}ms > ${ttfbBudget}ms`
    );
}

if (Number.isFinite(fcpMs) && fcpMs > fcpBudget) {
    failures.push(`FCP ${fcpMs.toFixed(1)}ms > ${fcpBudget}ms`);
}

if (Number.isFinite(tbtMs) && tbtMs > tbtBudget) {
    failures.push(`TBT ${tbtMs.toFixed(1)}ms > ${tbtBudget}ms`);
}

console.log(
    JSON.stringify(
        {
            route,
            formFactor,
            budgets: {
                lcpMs: lcpBudget,
                inpMs: inpBudget,
                cls: clsBudget,
                ttfbMs: ttfbBudget,
                fcpMs: fcpBudget,
                tbtMs: tbtBudget,
            },
            actual: { lcpMs, inpMs, cls, ttfbMs, fcpMs, tbtMs },
        },
        null,
        2
    )
);

if (failures.length > 0) {
    console.error(`Performance budget failure for ${route} (${formFactor}):`);
    for (const failure of failures) {
        console.error(`- ${failure}`);
    }
    process.exit(1);
}
