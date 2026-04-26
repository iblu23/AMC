#!/usr/bin/env node
/**
 * Ensures marketing route RSC client-reference manifests do not reference
 * admin-only client modules (session shell, admin layout, etc.).
 *
 * Run after `npm run build` (see package.json postbuild).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const MARKETING_MANIFEST_ROOT = join(ROOT, '.next/server/app/[locale]/(marketing)');
const MANIFEST_SUFFIX = 'page_client-reference-manifest.js';

const MARKETING_CHUNK_MARKERS = ['/(marketing)/', '%5Blocale%5D/(marketing)/'];

function includesAny(value, needles) {
    for (const needle of needles) {
        if (value.includes(needle)) return true;
    }
    return false;
}

function parseManifestEntry(content) {
    const context = { globalThis: { __RSC_MANIFEST: {} } };
    vm.createContext(context);
    vm.runInContext(content, context, { timeout: 1500 });

    const manifest = context.globalThis?.__RSC_MANIFEST;
    if (!manifest || typeof manifest !== 'object') return null;

    const routeKey = Object.keys(manifest).find((key) => key.includes('/(marketing)/'));
    if (!routeKey) return null;

    return manifest[routeKey] ?? null;
}

function walkManifestFiles(dir) {
    /** @type {string[]} */
    const out = [];
    if (!existsSync(dir)) return out;

    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const abs = join(dir, entry.name);
        if (entry.isDirectory()) {
            out.push(...walkManifestFiles(abs));
            continue;
        }
        if (entry.isFile() && entry.name === MANIFEST_SUFFIX) {
            out.push(abs);
        }
    }
    return out;
}

const files = walkManifestFiles(MARKETING_MANIFEST_ROOT);

if (files.length === 0) {
    console.error(
        `[verify-marketing-client-manifest] No manifests under ${MARKETING_MANIFEST_ROOT}.\n` +
            'Run `npm run build` first so .next output exists.'
    );
    process.exit(1);
}

let failed = false;
for (const abs of files) {
    const rel = abs.slice(ROOT.length + 1);
    let content;
    try {
        content = readFileSync(abs, 'utf8');
    } catch {
        console.error(`[verify-marketing-client-manifest] Could not read: ${rel}`);
        failed = true;
        continue;
    }

    let entry;
    try {
        entry = parseManifestEntry(content);
    } catch (error) {
        console.error(
            `[verify-marketing-client-manifest] Could not parse manifest payload in: ${rel}`
        );
        if (error instanceof Error && error.message) {
            console.error(`[verify-marketing-client-manifest] ${error.message}`);
        }
        failed = true;
        continue;
    }

    if (!entry || typeof entry !== 'object') {
        console.error(
            `[verify-marketing-client-manifest] Missing marketing manifest entry in: ${rel}`
        );
        failed = true;
        continue;
    }

    const clientModules = entry.clientModules;
    if (!clientModules || typeof clientModules !== 'object') {
        console.error(`[verify-marketing-client-manifest] Missing clientModules in: ${rel}`);
        failed = true;
        continue;
    }

    for (const [modulePath, moduleMeta] of Object.entries(clientModules)) {
        const modulePathText = String(modulePath);
        const metaText = JSON.stringify(moduleMeta);
        const hasMarketingChunk = includesAny(metaText, MARKETING_CHUNK_MARKERS);

        const isAdminClientModule =
            modulePathText.includes('/src/components/admin/') ||
            modulePathText.includes('/src/app/[locale]/(admin)/') ||
            modulePathText.includes('/src/app/[locale]/admin/');

        if (isAdminClientModule && hasMarketingChunk) {
            console.error(
                `[verify-marketing-client-manifest] Admin client module reachable from marketing chunk in:\n  ${rel}\n  module: ${modulePathText}`
            );
            failed = true;
        }

        const isMarketingModule = modulePathText.includes('/(marketing)/');
        if (isMarketingModule && metaText.includes('/(admin)/')) {
            console.error(
                `[verify-marketing-client-manifest] Marketing module references admin chunk in:\n  ${rel}\n  module: ${modulePathText}`
            );
            failed = true;
        }
    }
}

if (failed) {
    console.error(
        '\nMarketing client-reference manifests must not load admin client modules into marketing chunks.\n' +
            'Keep admin-only modules isolated to admin route groups and avoid cross-boundary client imports.'
    );
    process.exit(1);
}

console.log(
    `[verify-marketing-client-manifest] OK — checked ${files.length} marketing page manifests.`
);
