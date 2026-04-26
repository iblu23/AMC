#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const DEFAULT_INPUT_DIR = '.lighthouseci';
const DEFAULT_OUT_DIR = '.next/analyze';
const DEFAULT_TARGET_KB = 310;

function toKb(bytes) {
    return Number((bytes / 1024).toFixed(1));
}

function parseArgs(argv) {
    const args = {
        input: '',
        outDir: DEFAULT_OUT_DIR,
        targetKb: DEFAULT_TARGET_KB,
        top: 12,
    };

    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        const next = argv[i + 1];
        if (!next) continue;

        if (arg === '--input') {
            args.input = next;
            i += 1;
        } else if (arg === '--out-dir') {
            args.outDir = next;
            i += 1;
        } else if (arg === '--target-kb') {
            args.targetKb = Number(next);
            i += 1;
        } else if (arg === '--top') {
            args.top = Number(next);
            i += 1;
        }
    }

    return args;
}

async function pathExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

async function collectLighthouseReports(dirPath) {
    if (!(await pathExists(dirPath))) return [];

    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const reports = [];

    for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
            reports.push(...(await collectLighthouseReports(fullPath)));
        } else if (entry.isFile() && /^lhr-.*\.json$/.test(entry.name)) {
            const stat = await fs.stat(fullPath);
            reports.push({ filePath: fullPath, mtimeMs: stat.mtimeMs });
        }
    }

    return reports;
}

async function resolveInput(input) {
    if (input) return input;

    const reports = await collectLighthouseReports(path.resolve(DEFAULT_INPUT_DIR));
    reports.sort((a, b) => b.mtimeMs - a.mtimeMs);

    if (!reports[0]) {
        throw new Error(
            `No Lighthouse reports found in ${DEFAULT_INPUT_DIR}. Run Lighthouse/LHCI or pass --input path/to/lhr.json.`
        );
    }

    return reports[0].filePath;
}

function normalizeUrl(url) {
    try {
        const parsed = new URL(url);
        return `${parsed.pathname}${parsed.search}`;
    } catch {
        return url;
    }
}

function classifyUrl(url) {
    if (url.includes('/_next/static/chunks/')) return 'next-client-chunk';
    if (url.includes('/_next/static/')) return 'next-static-asset';
    if (/^https?:\/\//.test(url) && !url.includes('127.0.0.1') && !url.includes('localhost')) {
        return 'third-party-script';
    }
    return 'app-script';
}

function recommendationFor(item) {
    const normalized = normalizeUrl(item.url);

    if (item.kind === 'third-party-script') {
        return 'Gate behind consent, first interaction, or idle callback; disable unused vendor plugins for this route.';
    }

    if (normalized.includes('three-vendor')) {
        return 'Keep 3D/WebGL imports behind dynamic import and render only after viewport or explicit user value.';
    }

    if (normalized.includes('sentry') || normalized.includes('analytics')) {
        return 'Move observability initialization to a lazy client boundary and load advanced features after FCP/interaction.';
    }

    if (item.kind === 'next-client-chunk') {
        return 'Open source-map-explorer for this chunk, replace barrel imports, move non-interactive logic to Server Components, or split below-fold UI with dynamic import.';
    }

    return 'Inspect module ownership and defer route-irrelevant code until it is needed.';
}

function extractUnusedJs(report) {
    const audit = report?.audits?.['unused-javascript'];
    const items = audit?.details?.items;

    if (!Array.isArray(items)) {
        throw new Error('The Lighthouse report does not contain audits["unused-javascript"].details.items.');
    }

    return items
        .filter((item) => Number.isFinite(item?.wastedBytes) && item.wastedBytes > 0)
        .map((item) => {
            const kind = classifyUrl(String(item.url ?? ''));
            const normalizedUrl = normalizeUrl(String(item.url ?? ''));
            return {
                url: String(item.url ?? ''),
                normalizedUrl,
                kind,
                totalBytes: Number(item.totalBytes) || 0,
                wastedBytes: Number(item.wastedBytes) || 0,
                wastedKb: toKb(Number(item.wastedBytes) || 0),
                wastedPercent: Number.isFinite(item.wastedPercent)
                    ? Number(item.wastedPercent.toFixed(1))
                    : null,
            };
        })
        .sort((a, b) => b.wastedBytes - a.wastedBytes);
}

function buildMarkdown(summary) {
    const lines = [
        '# Unused JavaScript Reduction Plan',
        '',
        `Input: \`${summary.input}\``,
        `Target: ${summary.targetKb} KiB`,
        `Measured unused JS: ${summary.totalWastedKb} KiB`,
        '',
        '## Priority Modules',
        '',
        '| Rank | Kind | Unused KiB | Waste | Module | Recommendation |',
        '| --- | --- | ---: | ---: | --- | --- |',
    ];

    summary.topItems.forEach((item, index) => {
        lines.push(
            `| ${index + 1} | ${item.kind} | ${item.wastedKb} | ${
                item.wastedPercent == null ? 'n/a' : `${item.wastedPercent}%`
            } | \`${item.normalizedUrl}\` | ${item.recommendation} |`
        );
    });

    lines.push('', '## Target Cut Set', '');
    lines.push(
        `The first ${summary.cutSet.length} item(s) account for ${summary.cutSetWastedKb} KiB, enough to cover the ${summary.targetKb} KiB target if removed, deferred, or split from the route.`
    );

    return `${lines.join('\n')}\n`;
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const input = await resolveInput(args.input);
    const report = JSON.parse(await fs.readFile(input, 'utf8'));
    const items = extractUnusedJs(report);
    const targetBytes = args.targetKb * 1024;

    let cumulative = 0;
    const cutSet = [];
    for (const item of items) {
        if (cumulative >= targetBytes) break;
        cumulative += item.wastedBytes;
        cutSet.push(item);
    }

    const topItems = items.slice(0, args.top).map((item) => ({
        ...item,
        recommendation: recommendationFor(item),
    }));

    const summary = {
        generatedAt: new Date().toISOString(),
        input: path.relative(process.cwd(), input).replaceAll('\\', '/'),
        targetKb: args.targetKb,
        totalWastedKb: toKb(items.reduce((sum, item) => sum + item.wastedBytes, 0)),
        cutSetWastedKb: toKb(cumulative),
        cutSet: cutSet.map((item) => ({
            normalizedUrl: item.normalizedUrl,
            kind: item.kind,
            wastedKb: item.wastedKb,
            wastedPercent: item.wastedPercent,
        })),
        topItems,
    };

    await fs.mkdir(args.outDir, { recursive: true });
    const jsonPath = path.join(args.outDir, 'unused-js-summary.json');
    const markdownPath = path.join(args.outDir, 'unused-js-summary.md');
    await fs.writeFile(jsonPath, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
    await fs.writeFile(markdownPath, buildMarkdown(summary), 'utf8');

    process.stdout.write(
        `Unused JS: ${summary.totalWastedKb} KiB. Target cut set: ${summary.cutSetWastedKb} KiB across ${summary.cutSet.length} item(s).\n`
    );
    process.stdout.write(`Wrote ${jsonPath} and ${markdownPath}\n`);
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
});
