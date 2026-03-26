#!/usr/bin/env tsx

import { config } from 'dotenv';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ENV_PATHS = ['.env.local', '.env.production.local', '.env', '.env.production'];
const DEFAULT_API_BASE_URL = 'https://api.figma.com/v1';
const OUTPUT_ROOT = path.join(process.cwd(), 'internal', 'design', 'figma-data');
const isDryRun = process.argv.includes('--dry-run');

for (const envPath of ENV_PATHS) {
    config({ path: envPath, override: false });
}

interface FigmaFileSpec {
    key: string;
    requestedName: string | null;
}

interface FigmaFileResponse {
    name: string;
    lastModified: string;
    version: string;
    editorType?: string;
    thumbnailUrl?: string | null;
    schemaVersion?: number;
    document: unknown;
    components?: Record<string, unknown>;
    componentSets?: Record<string, unknown>;
    styles?: Record<string, unknown>;
}

interface SyncedFileManifestEntry {
    fileKey: string;
    requestedName: string | null;
    resolvedName: string;
    slug: string;
    version: string;
    lastModified: string;
    syncedAt: string;
    outputDirectory: string;
    snapshotFile: string;
    summaryFile: string;
}

function parseFileSpecs(rawValue: string | undefined): FigmaFileSpec[] {
    if (!rawValue) {
        return [];
    }

    return rawValue
        .split(/\r?\n|,|;/)
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((entry) => {
            const separatorIndex = entry.indexOf('=');

            if (separatorIndex === -1) {
                return {
                    key: entry,
                    requestedName: null,
                };
            }

            const requestedName = entry.slice(0, separatorIndex).trim();
            const key = entry.slice(separatorIndex + 1).trim();

            return {
                key,
                requestedName: requestedName || null,
            };
        })
        .filter((entry) => entry.key.length > 0);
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

function getRequiredToken(): string {
    const token = process.env.FIGMA_API_TOKEN || process.env.FIGMA_TOKEN;

    if (!token) {
        throw new Error(
            'Missing Figma token. Set FIGMA_API_TOKEN in a local env file or deployment secret store.'
        );
    }

    return token;
}

function getConfiguredFiles(): FigmaFileSpec[] {
    const rawValue = process.env.FIGMA_FILE_KEYS;
    const files = parseFileSpecs(rawValue);

    if (files.length === 0) {
        throw new Error(
            'Missing FIGMA_FILE_KEYS. Example: FIGMA_FILE_KEYS="Marketing Site=abc123,Admin Shell=def456"'
        );
    }

    return files;
}

async function fetchFile(
    apiBaseUrl: string,
    token: string,
    fileKey: string
): Promise<FigmaFileResponse> {
    const response = await fetch(`${apiBaseUrl}/files/${encodeURIComponent(fileKey)}`, {
        headers: {
            'X-Figma-Token': token,
        },
    });

    if (!response.ok) {
        const responseText = await response.text();
        throw new Error(
            `Figma API request failed for file ${fileKey}: ${response.status} ${response.statusText} ${responseText}`
        );
    }

    return (await response.json()) as FigmaFileResponse;
}

async function ensureOutputDirectory(dirPath: string): Promise<void> {
    await mkdir(dirPath, { recursive: true });
}

async function writeJsonFile(filePath: string, value: unknown): Promise<void> {
    await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function syncSingleFile(
    apiBaseUrl: string,
    token: string,
    fileSpec: FigmaFileSpec,
    syncedAt: string
): Promise<SyncedFileManifestEntry> {
    const payload = await fetchFile(apiBaseUrl, token, fileSpec.key);
    const resolvedName = fileSpec.requestedName || payload.name;
    const slug = `${slugify(resolvedName)}-${fileSpec.key.slice(0, 8)}`;
    const outputDirectory = path.join(OUTPUT_ROOT, slug);
    const snapshotFile = path.join(outputDirectory, 'file.json');
    const summaryFile = path.join(outputDirectory, 'summary.json');

    await ensureOutputDirectory(outputDirectory);

    await writeJsonFile(snapshotFile, payload);
    await writeJsonFile(summaryFile, {
        fileKey: fileSpec.key,
        requestedName: fileSpec.requestedName,
        resolvedName,
        slug,
        version: payload.version,
        lastModified: payload.lastModified,
        editorType: payload.editorType ?? null,
        thumbnailUrl: payload.thumbnailUrl ?? null,
        schemaVersion: payload.schemaVersion ?? null,
        syncedAt,
    });

    return {
        fileKey: fileSpec.key,
        requestedName: fileSpec.requestedName,
        resolvedName,
        slug,
        version: payload.version,
        lastModified: payload.lastModified,
        syncedAt,
        outputDirectory: path.relative(process.cwd(), outputDirectory),
        snapshotFile: path.relative(process.cwd(), snapshotFile),
        summaryFile: path.relative(process.cwd(), summaryFile),
    };
}

async function main(): Promise<void> {
    const apiBaseUrl = process.env.FIGMA_API_BASE_URL || DEFAULT_API_BASE_URL;
    const token = getRequiredToken();
    const configuredFiles = getConfiguredFiles();
    const syncedAt = new Date().toISOString();

    if (isDryRun) {
        process.stdout.write('Figma sync dry run\n');
        process.stdout.write(`API base URL: ${apiBaseUrl}\n`);
        process.stdout.write(`Output root: ${path.relative(process.cwd(), OUTPUT_ROOT)}\n`);
        process.stdout.write('Files:\n');

        for (const fileSpec of configuredFiles) {
            process.stdout.write(`- ${fileSpec.requestedName || 'unnamed'} (${fileSpec.key})\n`);
        }

        return;
    }

    await ensureOutputDirectory(OUTPUT_ROOT);

    const manifestEntries: SyncedFileManifestEntry[] = [];

    for (const fileSpec of configuredFiles) {
        const manifestEntry = await syncSingleFile(apiBaseUrl, token, fileSpec, syncedAt);
        manifestEntries.push(manifestEntry);
        process.stdout.write(
            `Synced ${manifestEntry.resolvedName} -> ${manifestEntry.outputDirectory}\n`
        );
    }

    await writeJsonFile(path.join(OUTPUT_ROOT, 'index.json'), {
        syncedAt,
        source: {
            apiBaseUrl,
            filesConfigured: configuredFiles.length,
        },
        files: manifestEntries,
    });
}

main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
});
