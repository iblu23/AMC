#!/usr/bin/env node
/**
 * Ensures marketing route RSC client-reference manifests do not reference
 * admin-only client modules (session shell, admin layout, etc.).
 *
 * Run after `npm run build` (see package.json postbuild).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const MARKETING_MANIFEST_ROOT = join(ROOT, '.next/server/app/[locale]/(marketing)');
const MANIFEST_SUFFIX = 'page_client-reference-manifest.js';

/** Substrings that must not appear in marketing manifests (admin boundary leaks). */
const FORBIDDEN_SUBSTRINGS = [
    'AdminSessionManager',
    '(admin)/layout',
    '[locale]/(admin)/layout',
    'components/admin/AdminSessionManager',
    'app/[locale]/(admin)/layout',
];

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

    for (const needle of FORBIDDEN_SUBSTRINGS) {
        if (content.includes(needle)) {
            console.error(
                `[verify-marketing-client-manifest] Forbidden substring "${needle}" in:\n  ${rel}`
            );
            failed = true;
        }
    }
}

if (failed) {
    console.error(
        '\nMarketing client-reference manifests must not pull admin layout/session client modules.\n' +
            'Keep Providers and admin-only imports under (admin) or src/app/[locale]/admin/ only.'
    );
    process.exit(1);
}

console.log(
    `[verify-marketing-client-manifest] OK — checked ${files.length} marketing page manifests.`
);
