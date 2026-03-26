#!/usr/bin/env tsx

/**
 * apply_auto_layout — Convert Tailwind flex/grid layout patterns to Figma Auto Layout specs.
 *
 * Reads a sync manifest (from sync-figma-nodes) and enriches each node with
 * accurate Auto Layout properties derived from the component's Tailwind classes.
 *
 * For each component node it resolves:
 *   - Layout direction (flex-row → HORIZONTAL, flex-col → VERTICAL)
 *   - Spacing (gap-*, space-x-*, space-y-* → itemSpacing)
 *   - Padding (p-*, px-*, py-*, pt/pr/pb/pl → individual padding)
 *   - Alignment (items-center, justify-between, etc. → primaryAxisAlignItems / counterAxisAlignItems)
 *   - Sizing (w-full → FILL, w-auto → HUG, fixed widths)
 *
 * Usage:
 *   npx tsx internal/design/tooling/apply-auto-layout.ts --latest
 *   npx tsx internal/design/tooling/apply-auto-layout.ts --dry-run --latest
 */

import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SyncManifest, FigmaNodeSpec } from './sync-figma-nodes.js';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const PROJECT_ROOT = process.cwd();
const FIGMA_DATA_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'figma-data');
const EXTRACTION_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'generated-ui');
const OUTPUT_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'figma-data');
const isDryRun = process.argv.includes('--dry-run');

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AutoLayoutSpec {
    layoutMode: 'HORIZONTAL' | 'VERTICAL' | 'NONE';
    primaryAxisSizingMode: 'FIXED' | 'AUTO';
    counterAxisSizingMode: 'FIXED' | 'AUTO';
    primaryAxisAlignItems: 'MIN' | 'MAX' | 'CENTER' | 'SPACE_BETWEEN';
    counterAxisAlignItems: 'MIN' | 'MAX' | 'CENTER' | 'BASELINE';
    paddingTop: number;
    paddingRight: number;
    paddingBottom: number;
    paddingLeft: number;
    itemSpacing: number;
    layoutWrap: 'NO_WRAP' | 'WRAP';
}

interface LayoutEnrichedManifest extends SyncManifest {
    layoutMeta: {
        enrichedAt: string;
        nodesEnriched: number;
        nodesSkipped: number;
    };
}

// ---------------------------------------------------------------------------
// Tailwind → Figma Layout Maps
// ---------------------------------------------------------------------------

// Tailwind spacing scale → pixel values
const TW_SPACING: Record<string, number> = {
    '0': 0,
    '0.5': 2,
    '1': 4,
    '1.5': 6,
    '2': 8,
    '2.5': 10,
    '3': 12,
    '3.5': 14,
    '4': 16,
    '5': 20,
    '6': 24,
    '7': 28,
    '8': 32,
    '9': 36,
    '10': 40,
    '11': 44,
    '12': 48,
    '14': 56,
    '16': 64,
    '20': 80,
    '24': 96,
    '28': 112,
    '32': 128,
    '36': 144,
    '40': 160,
    '44': 176,
    '48': 192,
    '52': 208,
    '56': 224,
    '60': 240,
    '64': 256,
    '72': 288,
    '80': 320,
    '96': 384,
};

function resolveSpacing(value: string): number {
    if (value === 'px') return 1;
    const fromMap = TW_SPACING[value];
    if (fromMap !== undefined) return fromMap;
    const num = parseFloat(value);
    if (!isNaN(num)) return num * 4; // default rem→px
    return 0;
}

// ---------------------------------------------------------------------------
// Class parsers
// ---------------------------------------------------------------------------

function detectLayoutDirection(classes: string[]): 'HORIZONTAL' | 'VERTICAL' | 'NONE' {
    // Check for explicit flex direction
    if (classes.some((c) => c === 'flex-row' || c === 'flex-row-reverse')) return 'HORIZONTAL';
    if (classes.some((c) => c === 'flex-col' || c === 'flex-col-reverse')) return 'VERTICAL';
    // Default flex without direction defaults to horizontal in CSS
    if (classes.some((c) => c === 'flex' || c === 'inline-flex')) return 'HORIZONTAL';
    // Grid as vertical
    if (classes.some((c) => c === 'grid' || c.startsWith('grid-cols-'))) return 'VERTICAL';
    return 'NONE';
}

function detectPrimaryAxisAlign(classes: string[]): AutoLayoutSpec['primaryAxisAlignItems'] {
    if (classes.includes('justify-center')) return 'CENTER';
    if (
        classes.includes('justify-between') ||
        classes.includes('justify-evenly') ||
        classes.includes('justify-around')
    )
        return 'SPACE_BETWEEN';
    if (classes.includes('justify-end')) return 'MAX';
    return 'MIN';
}

function detectCounterAxisAlign(classes: string[]): AutoLayoutSpec['counterAxisAlignItems'] {
    if (classes.includes('items-center')) return 'CENTER';
    if (classes.includes('items-end')) return 'MAX';
    if (classes.includes('items-baseline')) return 'BASELINE';
    return 'MIN';
}

function detectPadding(classes: string[]): {
    top: number;
    right: number;
    bottom: number;
    left: number;
} {
    const padding = { top: 0, right: 0, bottom: 0, left: 0 };

    for (const cls of classes) {
        // Uniform padding
        const pAll = cls.match(/^p-(\S+)$/);
        if (pAll) {
            const v = resolveSpacing(pAll[1]);
            padding.top = padding.right = padding.bottom = padding.left = v;
            continue;
        }
        // Horizontal padding
        const pX = cls.match(/^px-(\S+)$/);
        if (pX) {
            const v = resolveSpacing(pX[1]);
            padding.left = padding.right = v;
            continue;
        }
        // Vertical padding
        const pY = cls.match(/^py-(\S+)$/);
        if (pY) {
            const v = resolveSpacing(pY[1]);
            padding.top = padding.bottom = v;
            continue;
        }
        // Individual paddings
        const pt = cls.match(/^pt-(\S+)$/);
        if (pt) {
            padding.top = resolveSpacing(pt[1]);
            continue;
        }
        const pr = cls.match(/^pr-(\S+)$/);
        if (pr) {
            padding.right = resolveSpacing(pr[1]);
            continue;
        }
        const pb = cls.match(/^pb-(\S+)$/);
        if (pb) {
            padding.bottom = resolveSpacing(pb[1]);
            continue;
        }
        const pl = cls.match(/^pl-(\S+)$/);
        if (pl) {
            padding.left = resolveSpacing(pl[1]);
            continue;
        }
    }

    return padding;
}

function detectItemSpacing(classes: string[]): number {
    for (const cls of classes) {
        // gap-*
        const gap = cls.match(/^gap-(\S+)$/);
        if (gap) return resolveSpacing(gap[1]);
        // gap-x-* or gap-y-* — pick first found
        const gapXY = cls.match(/^gap-[xy]-(\S+)$/);
        if (gapXY) return resolveSpacing(gapXY[1]);
        // space-x-*
        const spX = cls.match(/^space-x-(\S+)$/);
        if (spX) return resolveSpacing(spX[1]);
        // space-y-*
        const spY = cls.match(/^space-y-(\S+)$/);
        if (spY) return resolveSpacing(spY[1]);
    }
    return 0;
}

function detectWrap(classes: string[]): 'WRAP' | 'NO_WRAP' {
    if (classes.includes('flex-wrap') || classes.includes('flex-wrap-reverse')) return 'WRAP';
    return 'NO_WRAP';
}

function detectSizingMode(classes: string[]): {
    primary: 'FIXED' | 'AUTO';
    counter: 'FIXED' | 'AUTO';
} {
    const isFullWidth = classes.includes('w-full');
    const isFullHeight = classes.includes('h-full');
    const isAutoWidth = classes.includes('w-auto') || classes.includes('w-fit');
    const isAutoHeight = classes.includes('h-auto') || classes.includes('h-fit');

    // Heuristic: full = FIXED (stretch to parent), auto = AUTO (hug content)
    return {
        primary: isFullWidth || isFullHeight ? 'FIXED' : 'AUTO',
        counter: isAutoWidth || isAutoHeight ? 'AUTO' : 'FIXED',
    };
}

// ---------------------------------------------------------------------------
// Main enrichment
// ---------------------------------------------------------------------------

function resolveAutoLayout(tailwindClasses: string[]): AutoLayoutSpec {
    const layoutMode = detectLayoutDirection(tailwindClasses);
    const padding = detectPadding(tailwindClasses);
    const sizing = detectSizingMode(tailwindClasses);

    return {
        layoutMode,
        primaryAxisSizingMode: sizing.primary,
        counterAxisSizingMode: sizing.counter,
        primaryAxisAlignItems: detectPrimaryAxisAlign(tailwindClasses),
        counterAxisAlignItems: detectCounterAxisAlign(tailwindClasses),
        paddingTop: padding.top,
        paddingRight: padding.right,
        paddingBottom: padding.bottom,
        paddingLeft: padding.left,
        itemSpacing: detectItemSpacing(tailwindClasses),
        layoutWrap: detectWrap(tailwindClasses),
    };
}

function enrichNode(node: FigmaNodeSpec, classesMap: Map<string, string[]>): boolean {
    const classes = classesMap.get(node.sourceFilePath) ?? classesMap.get(node.name) ?? [];
    if (classes.length === 0) return false;

    const layout = resolveAutoLayout(classes);
    node.properties.layoutMode = layout.layoutMode;
    node.properties.paddingTop = layout.paddingTop;
    node.properties.paddingRight = layout.paddingRight;
    node.properties.paddingBottom = layout.paddingBottom;
    node.properties.paddingLeft = layout.paddingLeft;
    node.properties.itemSpacing = layout.itemSpacing;

    // Store extended layout in design tokens for downstream tools
    node.designTokens['_layoutWrap'] = layout.layoutWrap;
    node.designTokens['_primaryAxisAlign'] = layout.primaryAxisAlignItems;
    node.designTokens['_counterAxisAlign'] = layout.counterAxisAlignItems;
    node.designTokens['_primaryAxisSizing'] = layout.primaryAxisSizingMode;
    node.designTokens['_counterAxisSizing'] = layout.counterAxisSizingMode;

    return true;
}

// ---------------------------------------------------------------------------
// Extraction data loader — for Tailwind class lookup
// ---------------------------------------------------------------------------

interface ExtractionComponent {
    name: string;
    filePath: string;
    tailwindClasses: string[];
}

interface ExtractionData {
    components: ExtractionComponent[];
    pages: Array<{ pageName: string; filePath: string; tailwindClasses: string[] }>;
}

async function loadClassesMap(): Promise<Map<string, string[]>> {
    const files = await readdir(EXTRACTION_ROOT);
    const latest = files
        .filter((f) => f.startsWith('extraction-') && f.endsWith('.json'))
        .sort()
        .reverse()[0];

    if (!latest) {
        console.warn(
            '[apply_auto_layout] No extraction data found — layout enrichment will use defaults.'
        );
        return new Map();
    }

    const raw = await readFile(path.join(EXTRACTION_ROOT, latest), 'utf-8');
    const data: ExtractionData = JSON.parse(raw);
    const map = new Map<string, string[]>();

    for (const comp of data.components) {
        map.set(comp.filePath, comp.tailwindClasses);
        map.set(comp.name, comp.tailwindClasses);
    }
    for (const page of data.pages) {
        map.set(page.filePath, page.tailwindClasses);
        map.set(page.pageName, page.tailwindClasses);
    }

    return map;
}

// ---------------------------------------------------------------------------
// File finder
// ---------------------------------------------------------------------------

async function findLatestManifest(): Promise<string> {
    const files = await readdir(FIGMA_DATA_ROOT);
    const matches = files
        .filter((f) => f.startsWith('sync-manifest-') && f.endsWith('.json'))
        .sort()
        .reverse();

    if (matches.length === 0) {
        throw new Error(
            `No sync-manifest-* files found in ${FIGMA_DATA_ROOT}. Run sync-figma-nodes first.`
        );
    }
    return path.join(FIGMA_DATA_ROOT, matches[0]);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<LayoutEnrichedManifest> {
    const manifestFile = await findLatestManifest();
    console.log(`[apply_auto_layout] Manifest: ${path.relative(PROJECT_ROOT, manifestFile)}`);

    const rawManifest = await readFile(manifestFile, 'utf-8');
    const manifest: SyncManifest = JSON.parse(rawManifest);

    // Load Tailwind classes from extraction data
    const classesMap = await loadClassesMap();
    console.log(`[apply_auto_layout] Classes loaded for ${classesMap.size} components/pages`);

    // Enrich each node
    let enriched = 0;
    let skipped = 0;
    for (const page of manifest.pages) {
        for (const node of page.children) {
            if (enrichNode(node, classesMap)) {
                enriched++;
            } else {
                skipped++;
            }
        }
    }

    const result: LayoutEnrichedManifest = {
        ...manifest,
        layoutMeta: {
            enrichedAt: new Date().toISOString(),
            nodesEnriched: enriched,
            nodesSkipped: skipped,
        },
    };

    // Write output
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outputFile = path.join(OUTPUT_ROOT, `layout-enriched-${timestamp}.json`);

    if (isDryRun) {
        console.log(
            `[apply_auto_layout] DRY RUN — would write to ${path.relative(PROJECT_ROOT, outputFile)}`
        );
    } else {
        await mkdir(OUTPUT_ROOT, { recursive: true });
        await writeFile(outputFile, JSON.stringify(result, null, 2), 'utf-8');
        console.log(`[apply_auto_layout] Output: ${path.relative(PROJECT_ROOT, outputFile)}`);
    }

    console.log(`[apply_auto_layout] Enriched: ${enriched} nodes, Skipped: ${skipped} nodes`);
    console.log(`[apply_auto_layout] Pages: ${result.stats.totalPages}`);

    return result;
}

main().catch((err) => {
    console.error('[apply_auto_layout] FATAL:', err);
    process.exit(1);
});

export type { AutoLayoutSpec, LayoutEnrichedManifest };
