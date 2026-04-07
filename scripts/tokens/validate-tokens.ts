#!/usr/bin/env tsx
/**
 * @file scripts/tokens/validate-tokens.ts
 * @description CI gate: validates that all *.tokens.json files conform to
 *              the expected schema and that no DESIGN.md-canonical tokens
 *              are silently missing.
 *
 * Usage:
 *   npx tsx scripts/tokens/validate-tokens.ts
 *
 * Exit code 0 = pass, 1 = validation failure (blocks CI).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const TOKEN_DIR = path.join(ROOT, 'src/design-system/tokens');

// ─── Required token keys from DESIGN.md Canonical Token Registry ─────────────
// Add a key here when you intentionally register a new canonical token.

const REQUIRED_BRAND_KEYS = [
    'brand-plum-deep',
    'brand-plum-dark',
    'brand-champagne',
    'surface-warm-1',
] as const;

/** Keys that live in AMC_SEMANTIC_COLOURS, not AMC_BRAND_COLOURS. */
const REQUIRED_SEMANTIC_KEYS = [
    'text-primary',
    'border-glass',
    'panel-bg-start',
    'glass-white-10',
    'glass-white-42',
] as const;

const REQUIRED_LAYOUT_KEYS = [
    'panel-border-radius',
    'panel-backdrop-filter',
    'cta-border-radius',
] as const;

const REQUIRED_ANIMATION_KEYS = ['hero-ease', 'glass-shimmer-duration', 'panel-mount'] as const;

// ─── Validation helpers ───────────────────────────────────────────────────────

interface TokenEntry {
    value: string;
    comment?: string;
    [k: string]: unknown;
}

type TokenBlock = Record<string, TokenEntry | string | Record<string, unknown>>;

let errors = 0;

function error(msg: string): void {
    console.error(`  ✗ ${msg}`);
    errors++;
}

function flatValues(block: TokenBlock): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(block)) {
        if (k.startsWith('$') || k === 'version' || k.startsWith('_')) continue;
        if (typeof v === 'object' && v !== null && 'value' in v) {
            out[k] = String((v as TokenEntry).value);
        } else if (typeof v === 'string') {
            out[k] = v;
        }
    }
    return out;
}

function checkRequired(
    values: Record<string, string>,
    required: readonly string[],
    context: string
): void {
    for (const key of required) {
        if (!(key in values)) {
            error(`[${context}] Required token key "${key}" is missing.`);
        }
    }
}

function checkTokenSchema(obj: TokenBlock, filePath: string): void {
    for (const [section, block] of Object.entries(obj)) {
        if (section.startsWith('$') || section === 'version') continue;
        if (typeof block !== 'object' || block === null) {
            error(`[${filePath}] Section "${section}" must be an object.`);
            continue;
        }
        if (section.startsWith('CSS_')) continue; // CSS var blocks use string values
        for (const [key, entry] of Object.entries(block as Record<string, unknown>)) {
            if (key.startsWith('$') || key.startsWith('_')) continue;
            if (typeof entry === 'object' && entry !== null && 'value' in entry) {
                const e = entry as TokenEntry;
                if (typeof e.value !== 'string' || e.value.trim() === '') {
                    error(
                        `[${filePath}] Token "${section}.${key}" has empty or non-string "value".`
                    );
                }
            }
        }
    }
}

// ─── Run validation ───────────────────────────────────────────────────────────

function run(): void {
    console.log('\n🔍  Validating AMC design tokens…\n');

    const tokenFiles = fs
        .readdirSync(TOKEN_DIR)
        .filter((f) => f.endsWith('.tokens.json'))
        .sort();

    if (tokenFiles.length === 0) {
        error(`No *.tokens.json files found in ${TOKEN_DIR}`);
    }

    for (const file of tokenFiles) {
        const filePath = path.join(TOKEN_DIR, file);
        let parsed: TokenBlock;

        try {
            parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as TokenBlock;
        } catch (e) {
            error(`[${file}] JSON parse error: ${String(e)}`);
            continue;
        }

        checkTokenSchema(parsed, file);

        if (file === 'brand.tokens.json') {
            const brandColours = parsed['AMC_BRAND_COLOURS'] as TokenBlock | undefined;
            const semanticColours = parsed['AMC_SEMANTIC_COLOURS'] as TokenBlock | undefined;
            if (brandColours)
                checkRequired(flatValues(brandColours), REQUIRED_BRAND_KEYS, 'AMC_BRAND_COLOURS');
            if (semanticColours)
                checkRequired(
                    flatValues(semanticColours),
                    REQUIRED_SEMANTIC_KEYS,
                    'AMC_SEMANTIC_COLOURS'
                );
        }

        if (file === 'layout.tokens.json') {
            const layoutBlock = parsed['AMC_LAYOUT'] as TokenBlock | undefined;
            if (layoutBlock)
                checkRequired(flatValues(layoutBlock), REQUIRED_LAYOUT_KEYS, 'AMC_LAYOUT');
        }

        if (file === 'animation.tokens.json') {
            const animBlock = parsed['AMC_ANIMATION'] as TokenBlock | undefined;
            if (animBlock)
                checkRequired(flatValues(animBlock), REQUIRED_ANIMATION_KEYS, 'AMC_ANIMATION');
        }

        console.log(`  ✓ ${file}`);
    }

    console.log('');

    if (errors > 0) {
        console.error(`❌  Token validation failed with ${errors} error(s).\n`);
        process.exit(1);
    } else {
        console.log('✅  All token files are valid.\n');
    }
}

run();
