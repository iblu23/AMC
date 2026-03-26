#!/usr/bin/env tsx

/**
 * save_design_snapshot — Save a versioned JSON snapshot of UI state.
 *
 * Reads data from stdin or a file path and saves it as a labelled, timestamped
 * snapshot in the design snapshots directory. Used at two points in the pipeline:
 *   - After extraction (raw-ui snapshot)
 *   - After enhancement (enhanced-ui snapshot)
 *
 * Usage:
 *   npx tsx internal/design/tooling/save-design-snapshot.ts --label "raw-ui" --input <path>
 *   npx tsx internal/design/tooling/save-design-snapshot.ts --label "enhanced-ui" --input <path>
 *   npx tsx internal/design/tooling/save-design-snapshot.ts --label "raw-ui" --latest-detection
 *   npx tsx internal/design/tooling/save-design-snapshot.ts --label "enhanced-ui" --latest-enhanced
 *   npx tsx internal/design/tooling/save-design-snapshot.ts --dry-run --label "test"
 *   echo '{"key":"value"}' | npx tsx internal/design/tooling/save-design-snapshot.ts --label "piped"
 */

import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const PROJECT_ROOT = process.cwd();
const SNAPSHOTS_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'snapshots');
const COMPONENTS_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'components');
const FIGMA_DATA_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'figma-data');
const isDryRun = process.argv.includes('--dry-run');

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SnapshotEnvelope {
    snapshotId: string;
    label: string;
    createdAt: string;
    pipelineStep: string;
    sourceFile: string | null;
    data: unknown;
}

interface SnapshotResult {
    file_path: string;
    snapshotId: string;
    label: string;
    dataKeys: string[];
    sizeBytes: number;
}

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------

function parseArgs(): {
    label: string;
    inputPath: string | null;
    latestDetection: boolean;
    latestEnhanced: boolean;
} {
    let label = '';
    let inputPath: string | null = null;
    const latestDetection = process.argv.includes('--latest-detection');
    const latestEnhanced = process.argv.includes('--latest-enhanced');

    for (let i = 0; i < process.argv.length; i++) {
        if (process.argv[i] === '--label' && process.argv[i + 1]) {
            label = process.argv[i + 1];
        }
        if (process.argv[i] === '--input' && process.argv[i + 1]) {
            inputPath = process.argv[i + 1];
        }
    }

    if (!label) {
        throw new Error('Missing --label argument. Example: --label "raw-ui"');
    }

    return { label, inputPath, latestDetection, latestEnhanced };
}

// ---------------------------------------------------------------------------
// Data source resolvers
// ---------------------------------------------------------------------------

async function findLatestFile(root: string, prefix: string): Promise<string> {
    const files = await readdir(root);
    const matches = files
        .filter((f) => f.startsWith(prefix) && f.endsWith('.json'))
        .sort()
        .reverse();

    if (matches.length === 0) {
        throw new Error(`No ${prefix}* files found in ${root}. Run the upstream tool first.`);
    }
    return path.join(root, matches[0]);
}

async function readStdin(): Promise<string> {
    return new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        const timeout = setTimeout(() => {
            if (chunks.length === 0) {
                reject(new Error('No data on stdin and no --input or --latest-* flag provided.'));
            }
        }, 2000);

        process.stdin.on('data', (chunk: Buffer | string) => {
            clearTimeout(timeout);
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        process.stdin.on('end', () => {
            clearTimeout(timeout);
            resolve(Buffer.concat(chunks).toString('utf-8'));
        });
        process.stdin.on('error', (err) => {
            clearTimeout(timeout);
            reject(err);
        });
    });
}

async function resolveData(
    args: ReturnType<typeof parseArgs>
): Promise<{ data: unknown; sourceFile: string | null }> {
    // Explicit file path
    if (args.inputPath) {
        const resolved = path.resolve(PROJECT_ROOT, args.inputPath);
        const raw = await readFile(resolved, 'utf-8');
        return { data: JSON.parse(raw), sourceFile: path.relative(PROJECT_ROOT, resolved) };
    }

    // Latest detection output (raw-ui snapshots)
    if (args.latestDetection) {
        const filePath = await findLatestFile(COMPONENTS_ROOT, 'detected-');
        const raw = await readFile(filePath, 'utf-8');
        return { data: JSON.parse(raw), sourceFile: path.relative(PROJECT_ROOT, filePath) };
    }

    // Latest enhanced output (enhanced-ui snapshots)
    if (args.latestEnhanced) {
        const filePath = await findLatestFile(FIGMA_DATA_ROOT, 'enhanced-');
        const raw = await readFile(filePath, 'utf-8');
        return { data: JSON.parse(raw), sourceFile: path.relative(PROJECT_ROOT, filePath) };
    }

    // Stdin
    if (!process.stdin.isTTY) {
        const raw = await readStdin();
        return { data: JSON.parse(raw), sourceFile: null };
    }

    throw new Error(
        'No data source. Use --input <path>, --latest-detection, --latest-enhanced, or pipe from stdin.'
    );
}

// ---------------------------------------------------------------------------
// Pipeline step inference
// ---------------------------------------------------------------------------

function inferPipelineStep(label: string): string {
    const lower = label.toLowerCase();
    if (lower.includes('raw') || lower.includes('extract')) return 'Step 4: Raw Snapshot';
    if (lower.includes('enhanced') || lower.includes('post')) return 'Step 8: Enhanced Snapshot';
    if (lower.includes('sync') || lower.includes('node')) return 'Step 5: Post-Sync';
    if (lower.includes('layout')) return 'Step 6: Post-Layout';
    return `Custom: ${label}`;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<SnapshotResult> {
    const args = parseArgs();
    const timestamp = new Date().toISOString();
    const dateLabel = timestamp.slice(0, 10);
    const timestampSlug = timestamp.replace(/[:.]/g, '-').slice(0, 19);
    const sanitizedLabel = args.label.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase();
    const snapshotId = `${sanitizedLabel}-${timestampSlug}`;

    console.log(`[save_design_snapshot] Label: ${args.label}`);
    console.log(`[save_design_snapshot] Snapshot ID: ${snapshotId}`);

    const { data, sourceFile } = await resolveData(args);

    const envelope: SnapshotEnvelope = {
        snapshotId,
        label: `[${dateLabel}] ${args.label}`,
        createdAt: timestamp,
        pipelineStep: inferPipelineStep(args.label),
        sourceFile,
        data,
    };

    const outputFile = path.join(SNAPSHOTS_ROOT, `${snapshotId}.json`);
    const content = JSON.stringify(envelope, null, 2);

    if (isDryRun) {
        console.log(
            `[save_design_snapshot] DRY RUN — would write to ${path.relative(PROJECT_ROOT, outputFile)}`
        );
        console.log(
            `[save_design_snapshot] Data keys: ${typeof data === 'object' && data !== null ? Object.keys(data).join(', ') : 'primitive'}`
        );
        console.log(`[save_design_snapshot] Size: ${Buffer.byteLength(content, 'utf-8')} bytes`);
        return {
            file_path: path.relative(PROJECT_ROOT, outputFile),
            snapshotId,
            label: envelope.label,
            dataKeys: [],
            sizeBytes: 0,
        };
    }

    await mkdir(SNAPSHOTS_ROOT, { recursive: true });
    await writeFile(outputFile, content, 'utf-8');

    const sizeBytes = Buffer.byteLength(content, 'utf-8');
    const dataKeys = typeof data === 'object' && data !== null ? Object.keys(data) : [];

    console.log(`[save_design_snapshot] Output: ${path.relative(PROJECT_ROOT, outputFile)}`);
    console.log(`[save_design_snapshot] Pipeline step: ${envelope.pipelineStep}`);
    console.log(`[save_design_snapshot] Source: ${sourceFile ?? 'stdin'}`);
    console.log(`[save_design_snapshot] Size: ${(sizeBytes / 1024).toFixed(1)} KB`);

    return {
        file_path: path.relative(PROJECT_ROOT, outputFile),
        snapshotId,
        label: envelope.label,
        dataKeys,
        sizeBytes,
    };
}

main().catch((err) => {
    console.error('[save_design_snapshot] FATAL:', err);
    process.exit(1);
});

export type { SnapshotEnvelope, SnapshotResult };
