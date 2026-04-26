#!/usr/bin/env tsx
/**
 * @file scripts/tokens/validate-primitives-catalog.ts
 * @description Governance hook for Step 4.
 * Validates primitive catalog schema integrity and referenced source paths.
 *
 * Usage:
 *   npx tsx scripts/tokens/validate-primitives-catalog.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const CATALOG_PATH = path.join(
    ROOT,
    'ai-config/docs/design-system-refactor/step-4-primitive-catalog.json'
);

const VALID_CATEGORIES = new Set([
    'spacing',
    'colors',
    'typography',
    'shadows',
    'zIndex',
    'motion',
]);

interface Recipe {
    name: string;
    snippet: string;
}

interface PrimitiveEntry {
    name: string;
    status: 'stable' | 'beta' | 'planned';
    import: string;
    source: string;
    usageConstraints: string[];
    defaultTokens: Record<string, string[]>;
    exampleRecipe: Recipe;
}

interface PrimitiveCatalogFile {
    version: string;
    catalog: Record<string, PrimitiveEntry[]>;
    compositionRules: {
        layeringOrder: string[];
        allowedImports: string[];
        forbiddenPatterns: string[];
    };
}

let errors = 0;

function fail(message: string): void {
    errors += 1;
    console.error(`  x ${message}`);
}

function ok(message: string): void {
    console.log(`  ok ${message}`);
}

function requireString(value: unknown, field: string, context: string): void {
    if (typeof value !== 'string' || value.trim().length === 0) {
        fail(`${context}: field "${field}" must be a non-empty string`);
    }
}

function requireStringArray(value: unknown, field: string, context: string): void {
    if (!Array.isArray(value) || value.length === 0 || value.some((v) => typeof v !== 'string')) {
        fail(`${context}: field "${field}" must be a non-empty string[]`);
    }
}

function validateDefaultTokens(defaultTokens: Record<string, string[]>, context: string): void {
    for (const [category, keys] of Object.entries(defaultTokens)) {
        if (!VALID_CATEGORIES.has(category)) {
            fail(`${context}: defaultTokens category "${category}" is invalid`);
        }
        if (!Array.isArray(keys) || keys.some((k) => typeof k !== 'string' || !k.trim())) {
            fail(`${context}: defaultTokens.${category} must be a non-empty string[]`);
        }
    }
}

function sourceIsFilesystemPath(source: string): boolean {
    return source.endsWith('.tsx') || source.endsWith('.ts') || source.includes('*.tokens.json');
}

function validateSourcePath(source: string, context: string): void {
    if (!sourceIsFilesystemPath(source)) {
        return;
    }

    if (source.includes('*')) {
        const globDir = source.split('*')[0];
        const resolvedDir = path.join(ROOT, globDir);
        if (!fs.existsSync(resolvedDir)) {
            fail(`${context}: source glob directory does not exist -> ${source}`);
        }
        return;
    }

    const resolved = path.join(ROOT, source);
    if (!fs.existsSync(resolved)) {
        fail(`${context}: source path does not exist -> ${source}`);
    }
}

function validatePrimitive(entry: PrimitiveEntry, group: string, idx: number): void {
    const context = `${group}[${idx}]`;

    requireString(entry.name, 'name', context);
    requireString(entry.status, 'status', context);
    requireString(entry.import, 'import', context);
    requireString(entry.source, 'source', context);
    requireStringArray(entry.usageConstraints, 'usageConstraints', context);

    if (!entry.exampleRecipe || typeof entry.exampleRecipe !== 'object') {
        fail(`${context}: exampleRecipe is required`);
    } else {
        requireString(entry.exampleRecipe.name, 'exampleRecipe.name', context);
        requireString(entry.exampleRecipe.snippet, 'exampleRecipe.snippet', context);
    }

    if (!entry.defaultTokens || typeof entry.defaultTokens !== 'object') {
        fail(`${context}: defaultTokens object is required`);
    } else {
        validateDefaultTokens(entry.defaultTokens, context);
    }

    if (!entry.import.startsWith('@/design-system')) {
        fail(`${context}: import must start with '@/design-system'`);
    }

    validateSourcePath(entry.source, context);
}

function run(): void {
    console.log('\nValidating Step 4 primitive catalog...\n');

    if (!fs.existsSync(CATALOG_PATH)) {
        fail(`Catalog file missing: ${path.relative(ROOT, CATALOG_PATH)}`);
        process.exit(1);
    }

    let parsed: PrimitiveCatalogFile;
    try {
        parsed = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8')) as PrimitiveCatalogFile;
    } catch (error) {
        fail(`Invalid JSON in catalog: ${String(error)}`);
        process.exit(1);
    }

    requireString(parsed.version, 'version', 'root');

    if (!parsed.catalog || typeof parsed.catalog !== 'object') {
        fail('root: catalog object is required');
    } else {
        for (const [group, items] of Object.entries(parsed.catalog)) {
            if (!Array.isArray(items) || items.length === 0) {
                fail(`catalog.${group} must be a non-empty array`);
                continue;
            }
            items.forEach((item, index) => validatePrimitive(item, `catalog.${group}`, index));
        }
    }

    if (!parsed.compositionRules || typeof parsed.compositionRules !== 'object') {
        fail('root: compositionRules object is required');
    } else {
        requireStringArray(
            parsed.compositionRules.layeringOrder,
            'compositionRules.layeringOrder',
            'root'
        );
        requireStringArray(
            parsed.compositionRules.allowedImports,
            'compositionRules.allowedImports',
            'root'
        );
        requireStringArray(
            parsed.compositionRules.forbiddenPatterns,
            'compositionRules.forbiddenPatterns',
            'root'
        );
    }

    if (errors > 0) {
        console.error(`\nCatalog validation failed with ${errors} error(s).\n`);
        process.exit(1);
    }

    ok('Primitive catalog schema and source paths validated');
    console.log('\nCatalog validation passed.\n');
}

run();
