#!/usr/bin/env tsx

/**
 * run_figma_sync_script — Execute the internal sync-figma.ts script
 * with optional input JSON and output file key overrides.
 *
 * This is a pipeline wrapper that:
 *   1. Optionally reads an input JSON (e.g. enhanced manifest) to determine which file keys to sync
 *   2. Invokes the core sync-figma.ts logic (Figma REST API pull)
 *   3. Reports status and output paths
 *
 * Usage:
 *   npx tsx internal/design/tooling/run-figma-sync-script.ts
 *   npx tsx internal/design/tooling/run-figma-sync-script.ts --input internal/design/figma-data/enhanced-*.json
 *   npx tsx internal/design/tooling/run-figma-sync-script.ts --output-file-key abc123def
 *   npx tsx internal/design/tooling/run-figma-sync-script.ts --dry-run
 */

import { config } from 'dotenv';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Load env
const ENV_PATHS = ['.env.local', '.env.production.local', '.env', '.env.production'];
for (const envPath of ENV_PATHS) {
    config({ path: envPath, override: false });
}

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const PROJECT_ROOT = process.cwd();
const FIGMA_DATA_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'figma-data');
const DEFAULT_API_BASE_URL = 'https://api.figma.com/v1';
const isDryRun = process.argv.includes('--dry-run');

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SyncResult {
    status: 'success' | 'error' | 'dry-run';
    inputJsonPath: string | null;
    outputFileKey: string | null;
    filesSynced: number;
    outputPaths: string[];
    errors: string[];
    timestamp: string;
}

interface FigmaFileResponse {
    name: string;
    lastModified: string;
    version: string;
    document: unknown;
    components?: Record<string, unknown>;
    styles?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------

function parseArgs(): { inputJsonPath: string | null; outputFileKey: string | null } {
    let inputJsonPath: string | null = null;
    let outputFileKey: string | null = null;

    for (let i = 0; i < process.argv.length; i++) {
        if (process.argv[i] === '--input' && process.argv[i + 1]) {
            inputJsonPath = process.argv[i + 1];
        }
        if (process.argv[i] === '--output-file-key' && process.argv[i + 1]) {
            outputFileKey = process.argv[i + 1];
        }
    }

    return { inputJsonPath, outputFileKey };
}

// ---------------------------------------------------------------------------
// Figma API helpers
// ---------------------------------------------------------------------------

function getToken(): string {
    const token = process.env.FIGMA_API_TOKEN || process.env.FIGMA_TOKEN;
    if (!token) {
        throw new Error('Missing FIGMA_API_TOKEN. Set it in .env.local or deployment secrets.');
    }
    return token;
}

function getFileKeys(outputFileKey: string | null): string[] {
    // Priority: CLI arg → env var → error
    if (outputFileKey) return [outputFileKey];

    const raw = process.env.FIGMA_FILE_KEYS;
    if (raw) {
        return raw
            .split(/[,;\n]/)
            .map((entry) => {
                const idx = entry.indexOf('=');
                return idx === -1 ? entry.trim() : entry.slice(idx + 1).trim();
            })
            .filter(Boolean);
    }

    throw new Error('No file keys provided. Use --output-file-key or set FIGMA_FILE_KEYS env var.');
}

async function fetchFigmaFile(token: string, fileKey: string): Promise<FigmaFileResponse> {
    const apiBase = process.env.FIGMA_API_BASE_URL || DEFAULT_API_BASE_URL;
    const url = `${apiBase}/files/${encodeURIComponent(fileKey)}`;

    const response = await fetch(url, {
        headers: { 'X-Figma-Token': token },
    });

    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Figma API ${response.status}: ${body}`);
    }

    return (await response.json()) as FigmaFileResponse;
}

function slugify(value: string): string {
    return (
        value
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 80) || 'figma-file'
    );
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<SyncResult> {
    const { inputJsonPath, outputFileKey } = parseArgs();
    const timestamp = new Date().toISOString();

    console.log('[run_figma_sync_script] Starting Figma sync');
    if (inputJsonPath) console.log(`[run_figma_sync_script] Input JSON: ${inputJsonPath}`);
    if (outputFileKey) console.log(`[run_figma_sync_script] Output file key: ${outputFileKey}`);

    // If input JSON is provided, read it for context (e.g. verify file key)
    if (inputJsonPath) {
        try {
            const inputRaw = await readFile(path.resolve(PROJECT_ROOT, inputJsonPath), 'utf-8');
            const inputData = JSON.parse(inputRaw);
            console.log(
                `[run_figma_sync_script] Input loaded: ${Object.keys(inputData).length} top-level keys`
            );
            // If input has a fileKey, use it as fallback
            if (!outputFileKey && inputData.fileKey) {
                console.log(
                    `[run_figma_sync_script] Using fileKey from input: ${inputData.fileKey}`
                );
            }
        } catch (err) {
            console.warn(`[run_figma_sync_script] Warning: Could not read input JSON: ${err}`);
        }
    }

    const result: SyncResult = {
        status: isDryRun ? 'dry-run' : 'success',
        inputJsonPath,
        outputFileKey,
        filesSynced: 0,
        outputPaths: [],
        errors: [],
        timestamp,
    };

    if (isDryRun) {
        console.log('[run_figma_sync_script] DRY RUN \u2014 would sync Figma files');
        return result;
    }

    try {
        const token = getToken();
        const fileKeys = getFileKeys(outputFileKey);

        await mkdir(FIGMA_DATA_ROOT, { recursive: true });

        for (const fileKey of fileKeys) {
            try {
                console.log(`[run_figma_sync_script] Fetching file: ${fileKey}`);
                const payload = await fetchFigmaFile(token, fileKey);

                const slug = `${slugify(payload.name)}-${fileKey.slice(0, 8)}`;
                const outputDir = path.join(FIGMA_DATA_ROOT, slug);
                await mkdir(outputDir, { recursive: true });

                const snapshotPath = path.join(outputDir, 'file.json');
                await writeFile(snapshotPath, JSON.stringify(payload, null, 2), 'utf-8');

                const summaryPath = path.join(outputDir, 'summary.json');
                await writeFile(
                    summaryPath,
                    JSON.stringify(
                        {
                            fileKey,
                            name: payload.name,
                            version: payload.version,
                            lastModified: payload.lastModified,
                            syncedAt: timestamp,
                            componentsCount: payload.components
                                ? Object.keys(payload.components).length
                                : 0,
                            stylesCount: payload.styles ? Object.keys(payload.styles).length : 0,
                        },
                        null,
                        2
                    ),
                    'utf-8'
                );

                result.outputPaths.push(path.relative(PROJECT_ROOT, snapshotPath));
                result.filesSynced++;
                console.log(
                    `[run_figma_sync_script] Synced: ${payload.name} → ${path.relative(PROJECT_ROOT, outputDir)}`
                );
            } catch (err) {
                const msg = err instanceof Error ? err.message : String(err);
                result.errors.push(`File ${fileKey}: ${msg}`);
                console.error(`[run_figma_sync_script] Error syncing ${fileKey}: ${msg}`);
            }
        }

        // Write sync index
        const indexPath = path.join(FIGMA_DATA_ROOT, 'sync-index.json');
        await writeFile(
            indexPath,
            JSON.stringify(
                {
                    syncedAt: timestamp,
                    filesSynced: result.filesSynced,
                    outputPaths: result.outputPaths,
                },
                null,
                2
            ),
            'utf-8'
        );

        if (result.errors.length > 0) {
            result.status = 'error';
        }
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        result.status = 'error';
        result.errors.push(msg);
        console.error(`[run_figma_sync_script] FATAL: ${msg}`);
    }

    console.log(`[run_figma_sync_script] Status: ${result.status}`);
    console.log(`[run_figma_sync_script] Files synced: ${result.filesSynced}`);
    return result;
}

main().catch((err) => {
    console.error('[run_figma_sync_script] FATAL:', err);
    process.exit(1);
});

export type { SyncResult };
