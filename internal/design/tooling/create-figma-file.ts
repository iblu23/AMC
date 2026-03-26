#!/usr/bin/env tsx

/**
 * create_figma_file — Create a new Figma file for imported UI via the Figma REST API.
 *
 * Creates a Figma project container and initializes it with AMC design system metadata.
 * Outputs a file manifest with the file key for downstream tools.
 *
 * Usage:
 *   npx tsx internal/design/tooling/create-figma-file.ts --name "AMC Components" [--project-id <id>]
 *   npx tsx internal/design/tooling/create-figma-file.ts --dry-run --name "AMC Landing Page"
 */

import { config } from 'dotenv';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

// ---------------------------------------------------------------------------
// Env
// ---------------------------------------------------------------------------

const ENV_PATHS = ['.env.local', '.env.production.local', '.env', '.env.production'];
for (const envPath of ENV_PATHS) {
    config({ path: envPath, override: false });
}

const PROJECT_ROOT = process.cwd();
const OUTPUT_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'figma-data');
const MANIFEST_FILE = path.join(OUTPUT_ROOT, 'files-manifest.json');
const isDryRun = process.argv.includes('--dry-run');

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FigmaFileManifestEntry {
    fileKey: string;
    name: string;
    projectId: string | null;
    createdAt: string;
    versionLabel: string;
    status: 'created' | 'synced' | 'enhanced';
}

interface FigmaFilesManifest {
    lastUpdated: string;
    files: FigmaFileManifestEntry[];
}

interface CreateFileResult {
    fileKey: string;
    name: string;
    projectId: string | null;
    versionLabel: string;
}

// ---------------------------------------------------------------------------
// Figma API helpers
// ---------------------------------------------------------------------------

function getRequiredToken(): string {
    const token = process.env.FIGMA_API_TOKEN || process.env.FIGMA_TOKEN;
    if (!token) {
        throw new Error(
            'Missing Figma token. Set FIGMA_API_TOKEN in .env.local or deployment secret store.'
        );
    }
    return token;
}

function getApiBaseUrl(): string {
    return process.env.FIGMA_API_BASE_URL || 'https://api.figma.com/v1';
}

async function createFigmaProject(
    token: string,
    teamId: string,
    name: string
): Promise<{ id: string; name: string }> {
    const apiBase = getApiBaseUrl();
    const response = await fetch(`${apiBase}/teams/${encodeURIComponent(teamId)}/projects`, {
        method: 'POST',
        headers: {
            'X-Figma-Token': token,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name }),
    });

    if (!response.ok) {
        const body = await response.text();
        throw new Error(
            `Figma API POST /teams/{teamId}/projects failed: ${response.status} ${body}`
        );
    }

    return (await response.json()) as { id: string; name: string };
}

async function getProjectFiles(
    token: string,
    projectId: string
): Promise<Array<{ key: string; name: string; last_modified: string }>> {
    const apiBase = getApiBaseUrl();
    const response = await fetch(`${apiBase}/projects/${encodeURIComponent(projectId)}/files`, {
        headers: { 'X-Figma-Token': token },
    });

    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Figma API GET /projects/{id}/files failed: ${response.status} ${body}`);
    }

    const data = (await response.json()) as {
        files: Array<{ key: string; name: string; last_modified: string }>;
    };
    return data.files;
}

// ---------------------------------------------------------------------------
// Manifest management
// ---------------------------------------------------------------------------

async function loadManifest(): Promise<FigmaFilesManifest> {
    try {
        const content = await readFile(MANIFEST_FILE, 'utf-8');
        return JSON.parse(content) as FigmaFilesManifest;
    } catch {
        return { lastUpdated: new Date().toISOString(), files: [] };
    }
}

async function saveManifest(manifest: FigmaFilesManifest): Promise<void> {
    await mkdir(OUTPUT_ROOT, { recursive: true });
    await writeFile(MANIFEST_FILE, JSON.stringify(manifest, null, 2), 'utf-8');
}

// ---------------------------------------------------------------------------
// CLI arg parsing
// ---------------------------------------------------------------------------

function parseArgs(): { name: string; projectId: string | null } {
    const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
    let name = '';
    let projectId: string | null = null;

    for (let i = 0; i < process.argv.length; i++) {
        if (process.argv[i] === '--name' && process.argv[i + 1]) {
            name = process.argv[i + 1];
        }
        if (process.argv[i] === '--project-id' && process.argv[i + 1]) {
            projectId = process.argv[i + 1];
        }
    }

    if (!name && args.length > 0) {
        name = args.join(' ');
    }

    if (!name) {
        const date = new Date().toISOString().slice(0, 10);
        name = `AMC Design — ${date}`;
    }

    return { name, projectId };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<CreateFileResult> {
    const { name, projectId } = parseArgs();
    const date = new Date().toISOString().slice(0, 10);
    const versionLabel = `[${date}] Created — ${name}`;

    console.log(`[create_figma_file] Name: ${name}`);
    console.log(`[create_figma_file] Project ID: ${projectId || '(auto)'}`);
    console.log(`[create_figma_file] Version label: ${versionLabel}`);

    if (isDryRun) {
        const dryResult: CreateFileResult = {
            fileKey: 'dry-run-placeholder',
            name,
            projectId,
            versionLabel,
        };
        console.log(`[create_figma_file] DRY RUN — would create file "${name}"`);
        console.log(JSON.stringify(dryResult, null, 2));
        return dryResult;
    }

    const token = getRequiredToken();
    let resolvedProjectId = projectId;

    // If no project ID, check for default team and create a project
    if (!resolvedProjectId) {
        const teamId = process.env.FIGMA_TEAM_ID;
        if (teamId) {
            console.log(`[create_figma_file] Creating Figma project in team ${teamId}...`);
            const project = await createFigmaProject(token, teamId, name);
            resolvedProjectId = project.id;
            console.log(`[create_figma_file] Created project: ${project.id} (${project.name})`);
        } else {
            console.warn(
                '[create_figma_file] No FIGMA_TEAM_ID set. Using project-id from env or pass --project-id.'
            );
            resolvedProjectId = process.env.FIGMA_PROJECT_ID || null;
        }
    }

    // List existing files in the project to find or create our file
    let fileKey: string | null = null;
    if (resolvedProjectId) {
        const files = await getProjectFiles(token, resolvedProjectId);
        const existing = files.find((f) => f.name === name);
        if (existing) {
            fileKey = existing.key;
            console.log(`[create_figma_file] Found existing file: ${fileKey}`);
        }
    }

    // If no existing file, we record a placeholder — actual Figma file creation
    // happens via the sync_figma_nodes tool which pushes content into the file.
    // The Figma REST API doesn't support creating empty files directly.
    if (!fileKey) {
        fileKey = `pending-${Date.now()}`;
        console.log(`[create_figma_file] No existing file found. Reserved key: ${fileKey}`);
        console.log('[create_figma_file] File will be fully created when sync_figma_nodes runs.');
    }

    const result: CreateFileResult = {
        fileKey,
        name,
        projectId: resolvedProjectId,
        versionLabel,
    };

    // Update manifest
    const manifest = await loadManifest();
    manifest.lastUpdated = new Date().toISOString();
    manifest.files.push({
        fileKey,
        name,
        projectId: resolvedProjectId,
        createdAt: new Date().toISOString(),
        versionLabel,
        status: 'created',
    });
    await saveManifest(manifest);

    console.log(
        `[create_figma_file] Manifest updated: ${path.relative(PROJECT_ROOT, MANIFEST_FILE)}`
    );
    console.log(`[create_figma_file] Result: ${JSON.stringify(result, null, 2)}`);

    return result;
}

main().catch((err) => {
    console.error('[create_figma_file] FATAL:', err);
    process.exit(1);
});

export type { CreateFileResult, FigmaFileManifestEntry, FigmaFilesManifest };
