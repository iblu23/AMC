#!/usr/bin/env tsx

/**
 * Bundle size budget checker.
 *
 * Reads the Next.js build manifest after `next build` and verifies that
 * chunk sizes stay within the defined budgets.  Works with both Webpack
 * and Turbopack (Next.js 15 default) which uses content-hashed chunk names.
 *
 * Exit code 1 when any budget is exceeded by more than the allowed
 * overflow (default 10 %, 0 % in --ci mode).
 *
 * Usage:
 *   npx tsx scripts/check-bundle-size.ts          # after a regular build
 *   npx tsx scripts/check-bundle-size.ts --ci      # strict mode (0 % overflow)
 */

import { promises as fs, createReadStream } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// ---------------------------------------------------------------------------
// Budget definitions  (gzipped KB)
// ---------------------------------------------------------------------------

interface BudgetConfig {
    /** First-load shared JS (rootMainFiles + polyfillFiles) */
    firstLoadMaxKB: number;
    /** Largest allowed single chunk */
    maxSingleChunkKB: number;
    /** Total client-side JS across all chunks */
    totalClientJSMaxKB: number;
}

const BUDGETS: BudgetConfig = {
    firstLoadMaxKB: 500,
    maxSingleChunkKB: 230,
    totalClientJSMaxKB: 2500,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const buildDir = path.join(process.cwd(), '.next');
const isCI = process.argv.includes('--ci');
const OVERFLOW_TOLERANCE = isCI ? 0 : 0.1; // 10 % tolerance for local dev

async function fileExists(p: string): Promise<boolean> {
    try {
        await fs.access(p);
        return true;
    } catch {
        return false;
    }
}

function gzipSize(filePath: string): Promise<number> {
    return new Promise((resolve, reject) => {
        let size = 0;
        const gzip = zlib.createGzip({ level: 9 });
        gzip.on('data', (chunk: Buffer) => {
            size += chunk.length;
        });
        gzip.on('end', () => resolve(size));
        gzip.on('error', reject);
        createReadStream(filePath).on('error', reject).pipe(gzip);
    });
}

function fmtKB(bytes: number): string {
    return (bytes / 1024).toFixed(1);
}

function statusIcon(actualKB: number, budgetKB: number): string {
    const ratio = actualKB / budgetKB;
    if (ratio > 1 + OVERFLOW_TOLERANCE) return '❌ FAIL';
    if (ratio > 1) return '⚠ WARN';
    if (ratio > 0.9) return '🟡 NEAR';
    return '✅ OK';
}

// ---------------------------------------------------------------------------
// Collect chunk files under .next/static/
// ---------------------------------------------------------------------------

async function collectJSFiles(dir: string): Promise<string[]> {
    const results: string[] = [];

    async function walk(d: string) {
        const entries = await fs.readdir(d, { withFileTypes: true });
        for (const entry of entries) {
            const full = path.join(d, entry.name);
            if (entry.isDirectory()) {
                await walk(full);
            } else if (entry.name.endsWith('.js')) {
                results.push(full);
            }
        }
    }

    await walk(dir);
    return results;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

interface BuildManifest {
    pages: Record<string, string[]>;
    rootMainFiles?: string[];
    polyfillFiles?: string[];
    lowPriorityFiles?: string[];
}

interface Violation {
    label: string;
    detail: string;
    actualKB: number;
    budgetKB: number;
}

async function main() {
    const staticDir = path.join(buildDir, 'static');

    if (!(await fileExists(staticDir))) {
        process.stderr.write('ERROR: .next/static not found. Run `npm run build` first.\n');
        process.exit(1);
    }

    const violations: Violation[] = [];
    const report: string[] = [];

    // ── 1. First-load JS (shared chunks loaded on every page) ───────────

    const manifestPath = path.join(buildDir, 'build-manifest.json');
    let firstLoadGz = 0;

    if (await fileExists(manifestPath)) {
        const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf-8')) as BuildManifest;

        // App Router: rootMainFiles + polyfillFiles are the shared JS
        const sharedFiles = [...(manifest.rootMainFiles ?? []), ...(manifest.polyfillFiles ?? [])];

        for (const relFile of sharedFiles) {
            const abs = path.join(buildDir, relFile);
            if (await fileExists(abs)) {
                firstLoadGz += await gzipSize(abs);
            }
        }

        const firstLoadKB = firstLoadGz / 1024;
        report.push(
            `  First-load JS (shared)     ${fmtKB(firstLoadGz).padStart(8)} KB gzip   budget: ${BUDGETS.firstLoadMaxKB} KB   ${statusIcon(firstLoadKB, BUDGETS.firstLoadMaxKB)}`
        );

        if (firstLoadKB > BUDGETS.firstLoadMaxKB * (1 + OVERFLOW_TOLERANCE)) {
            violations.push({
                label: 'First-load JS (shared)',
                detail: `${sharedFiles.length} shared chunks`,
                actualKB: firstLoadKB,
                budgetKB: BUDGETS.firstLoadMaxKB,
            });
        }
    }

    // ── 2. All client JS chunks ─────────────────────────────────────────

    const allFiles = await collectJSFiles(staticDir);
    let totalClientGz = 0;
    let largestChunkGz = 0;
    let largestChunkFile = '';

    interface ChunkInfo {
        file: string;
        rawBytes: number;
        gzBytes: number;
    }

    const chunks: ChunkInfo[] = [];

    for (const file of allFiles) {
        const stat = await fs.stat(file);
        const gz = await gzipSize(file);
        totalClientGz += gz;
        chunks.push({
            file: path.relative(buildDir, file),
            rawBytes: stat.size,
            gzBytes: gz,
        });
        if (gz > largestChunkGz) {
            largestChunkGz = gz;
            largestChunkFile = path.relative(buildDir, file);
        }
    }

    // Sort largest-first for the report
    chunks.sort((a, b) => b.gzBytes - a.gzBytes);

    const totalClientKB = totalClientGz / 1024;
    report.push(
        `  Total client JS            ${fmtKB(totalClientGz).padStart(8)} KB gzip   budget: ${BUDGETS.totalClientJSMaxKB} KB   ${statusIcon(totalClientKB, BUDGETS.totalClientJSMaxKB)}   (${allFiles.length} chunks)`
    );

    if (totalClientKB > BUDGETS.totalClientJSMaxKB * (1 + OVERFLOW_TOLERANCE)) {
        violations.push({
            label: 'Total client JS',
            detail: `${allFiles.length} chunks`,
            actualKB: totalClientKB,
            budgetKB: BUDGETS.totalClientJSMaxKB,
        });
    }

    // ── 3. Largest single chunk ─────────────────────────────────────────

    const largestKB = largestChunkGz / 1024;
    report.push(
        `  Largest single chunk       ${fmtKB(largestChunkGz).padStart(8)} KB gzip   budget: ${BUDGETS.maxSingleChunkKB} KB   ${statusIcon(largestKB, BUDGETS.maxSingleChunkKB)}   ${largestChunkFile}`
    );

    if (largestKB > BUDGETS.maxSingleChunkKB * (1 + OVERFLOW_TOLERANCE)) {
        violations.push({
            label: 'Largest single chunk',
            detail: largestChunkFile,
            actualKB: largestKB,
            budgetKB: BUDGETS.maxSingleChunkKB,
        });
    }

    // ── 4. Top 10 largest chunks (informational) ────────────────────────

    report.push('');
    report.push('  Top 10 largest chunks:');
    for (const chunk of chunks.slice(0, 10)) {
        report.push(
            `    ${fmtKB(chunk.gzBytes).padStart(8)} KB gzip  (${fmtKB(chunk.rawBytes).padStart(8)} KB raw)  ${chunk.file}`
        );
    }

    // ── Output ──────────────────────────────────────────────────────────

    process.stdout.write('\n📦 Bundle Size Report\n');
    process.stdout.write(
        `   Mode: ${isCI ? 'CI (strict, 0% overflow)' : `local (${(OVERFLOW_TOLERANCE * 100).toFixed(0)}% overflow tolerance)`}\n`
    );
    process.stdout.write('─'.repeat(100) + '\n');
    for (const line of report) {
        process.stdout.write(line + '\n');
    }
    process.stdout.write('─'.repeat(100) + '\n');

    if (violations.length > 0) {
        process.stdout.write(`\n❌ ${violations.length} budget violation(s):\n`);
        for (const v of violations) {
            process.stdout.write(
                `   • ${v.label}: ${v.actualKB.toFixed(1)} KB (budget ${v.budgetKB} KB) — ${v.detail}\n`
            );
        }
        process.exit(1);
    } else {
        process.stdout.write('\n✅ All bundle size budgets passed.\n');
    }
}

main().catch((err: unknown) => {
    process.stderr.write(`Bundle size check failed: ${String(err)}\n`);
    process.exit(1);
});
