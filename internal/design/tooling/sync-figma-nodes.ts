#!/usr/bin/env tsx

/**
 * sync_figma_nodes — Create or update nodes in a Figma file from detected components.
 *
 * Reads detected components (from detect-components) and normalized tokens,
 * then pushes structured page/component/token data into a Figma file via the
 * Figma Plugin API (or generates a structured manifest for Stitch MCP consumption).
 *
 * For each component, it produces a Figma-ready node specification with:
 *   - Correct layer hierarchy matching the component's DOM structure
 *   - Design token references (colors, typography, spacing, shape)
 *   - Version labels for traceability
 *
 * Usage:
 *   npx tsx internal/design/tooling/sync-figma-nodes.ts --file-key <key> [--latest]
 *   npx tsx internal/design/tooling/sync-figma-nodes.ts --dry-run --latest
 */

import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { DetectionResult, DetectedComponent, SyncPriority } from './detect-components.js';
import type { TokenMappingResult } from '../tokenMapper.js';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const PROJECT_ROOT = process.cwd();
const COMPONENTS_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'components');
const TOKENS_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'tokens');
const OUTPUT_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'figma-data');
const isDryRun = process.argv.includes('--dry-run');

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FigmaNodeSpec {
    id: string;
    name: string;
    type: 'PAGE' | 'FRAME' | 'COMPONENT' | 'COMPONENT_SET' | 'TEXT' | 'RECTANGLE' | 'GROUP';
    category: string;
    syncPriority: SyncPriority;
    properties: {
        width?: number;
        height?: number;
        cornerRadius?: number;
        fills?: FigmaFill[];
        strokes?: FigmaStroke[];
        effects?: FigmaEffect[];
        layoutMode?: 'HORIZONTAL' | 'VERTICAL' | 'NONE';
        paddingTop?: number;
        paddingRight?: number;
        paddingBottom?: number;
        paddingLeft?: number;
        itemSpacing?: number;
    };
    designTokens: Record<string, string>;
    children?: FigmaNodeSpec[];
    screenDescription: string;
    sourceFilePath: string;
}

interface FigmaFill {
    type: 'SOLID' | 'GRADIENT_LINEAR' | 'GRADIENT_RADIAL';
    color?: { r: number; g: number; b: number; a: number };
    gradientStops?: Array<{
        position: number;
        color: { r: number; g: number; b: number; a: number };
    }>;
    visible: boolean;
    opacity: number;
}

interface FigmaStroke {
    type: 'SOLID';
    color: { r: number; g: number; b: number; a: number };
    visible: boolean;
}

interface FigmaEffect {
    type: 'DROP_SHADOW' | 'INNER_SHADOW' | 'LAYER_BLUR' | 'BACKGROUND_BLUR';
    radius: number;
    color?: { r: number; g: number; b: number; a: number };
    offset?: { x: number; y: number };
    visible: boolean;
}

interface FigmaPageSpec {
    name: string;
    children: FigmaNodeSpec[];
}

interface SyncManifest {
    timestamp: string;
    fileKey: string;
    versionLabel: string;
    sourceDetection: string;
    sourceTokens: string | null;
    pages: FigmaPageSpec[];
    stats: {
        totalNodes: number;
        totalPages: number;
        bySyncPriority: Record<string, number>;
        byCategory: Record<string, number>;
    };
}

interface ComponentTokenBinding {
    name: string;
    filePath: string;
    source: 'component' | 'page';
    tokens: TokenMappingResult;
}

interface NormalizedTokensFile {
    design_tokens?: {
        componentBindings?: ComponentTokenBinding[];
    };
}

// ---------------------------------------------------------------------------
// AMC Color Helpers
// ---------------------------------------------------------------------------

function hexToRgba(hex: string, alpha = 1): { r: number; g: number; b: number; a: number } {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return { r, g, b, a: alpha };
}

// AMC design system colors
const AMC_COLORS = {
    gold: hexToRgba('#cea277'),
    cashmere: hexToRgba('#f0e8ef'),
    iris: hexToRgba('#ede8f5'),
    darkPlum: hexToRgba('#2d202c'),
    white: hexToRgba('#ffffff'),
    transparent: { r: 0, g: 0, b: 0, a: 0 },
};

function appendBindingTokens(
    designTokens: Record<string, string>,
    binding: ComponentTokenBinding | undefined
): Record<string, string> {
    if (!binding) {
        return designTokens;
    }

    const next = { ...designTokens };
    if (binding.tokens.colors.length > 0) {
        next['tokenBindings.colors'] = binding.tokens.colors.join('|');
    }
    if (binding.tokens.spacing.length > 0) {
        next['tokenBindings.spacing'] = binding.tokens.spacing.join('|');
    }
    if (binding.tokens.radius.length > 0) {
        next['tokenBindings.radius'] = binding.tokens.radius.join('|');
    }
    if (binding.tokens.typography.length > 0) {
        next['tokenBindings.typography'] = binding.tokens.typography.join('|');
    }

    return next;
}

// ---------------------------------------------------------------------------
// Node builders
// ---------------------------------------------------------------------------

function buildGlassPanelNode(comp: DetectedComponent): FigmaNodeSpec {
    return {
        id: `node-${comp.name}`,
        name: comp.name,
        type: 'COMPONENT',
        category: comp.category,
        syncPriority: comp.syncPriority,
        properties: {
            width: 400,
            height: 300,
            cornerRadius: 20,
            fills: [
                {
                    type: 'SOLID',
                    color: { ...AMC_COLORS.white, a: 0.45 },
                    visible: true,
                    opacity: 0.45,
                },
            ],
            effects: [
                // Layer 0: Ambient glow
                {
                    type: 'DROP_SHADOW',
                    radius: 64,
                    color: { ...AMC_COLORS.cashmere, a: 0.18 },
                    offset: { x: 0, y: 0 },
                    visible: true,
                },
                // Layer 1: Purple/gold glow
                {
                    type: 'DROP_SHADOW',
                    radius: 16,
                    color: { ...AMC_COLORS.gold, a: 0.35 },
                    offset: { x: 0, y: 4 },
                    visible: true,
                },
                // Backdrop blur (Layer 3)
                { type: 'BACKGROUND_BLUR', radius: 24, visible: true },
            ],
            strokes: [{ type: 'SOLID', color: { ...AMC_COLORS.gold, a: 0.2 }, visible: true }],
            layoutMode: 'VERTICAL',
            paddingTop: 32,
            paddingRight: 32,
            paddingBottom: 32,
            paddingLeft: 32,
            itemSpacing: 16,
        },
        designTokens: {
            'fill-primary': '--beige-cashmere-hex',
            'fill-accent': '--beige-richest-hex',
            'text-primary': '--dark-plum',
            blur: 'backdrop-blur-xl',
            radius: 'rounded-[1.25rem]',
        },
        children: [],
        screenDescription: comp.screenDescription,
        sourceFilePath: comp.filePath,
    };
}

function buildHeaderNode(comp: DetectedComponent, binding?: ComponentTokenBinding): FigmaNodeSpec {
    return {
        id: `node-${comp.name}`,
        name: comp.name,
        type: 'COMPONENT',
        category: comp.category,
        syncPriority: comp.syncPriority,
        properties: {
            width: 1440,
            height: 72,
            cornerRadius: 0,
            fills: [{ type: 'SOLID', color: AMC_COLORS.transparent, visible: true, opacity: 0 }],
            layoutMode: 'HORIZONTAL',
            paddingTop: 16,
            paddingRight: 32,
            paddingBottom: 16,
            paddingLeft: 32,
            itemSpacing: 24,
        },
        designTokens: appendBindingTokens(
            {
                background: 'bg-transparent',
                'text-primary': '--dark-plum',
                'text-accent': '--beige-richest-hex',
                'letter-spacing': 'tracking-widest',
            },
            binding
        ),
        children: [],
        screenDescription: comp.screenDescription,
        sourceFilePath: comp.filePath,
    };
}

function buildSectionNode(comp: DetectedComponent, binding?: ComponentTokenBinding): FigmaNodeSpec {
    return {
        id: `node-${comp.name}`,
        name: comp.name,
        type: 'FRAME',
        category: comp.category,
        syncPriority: comp.syncPriority,
        properties: {
            width: 1440,
            height: 600,
            fills: [
                {
                    type: 'GRADIENT_LINEAR',
                    gradientStops: [
                        { position: 0, color: AMC_COLORS.cashmere },
                        { position: 1, color: AMC_COLORS.iris },
                    ],
                    visible: true,
                    opacity: 1,
                },
            ],
            layoutMode: 'VERTICAL',
            paddingTop: 80,
            paddingRight: 64,
            paddingBottom: 80,
            paddingLeft: 64,
            itemSpacing: 32,
        },
        designTokens: appendBindingTokens(
            {
                'bg-from': '--beige-cashmere-hex',
                'bg-to': '--beige-iris-hex',
                'text-primary': '--dark-plum',
            },
            binding
        ),
        children: [],
        screenDescription: comp.screenDescription,
        sourceFilePath: comp.filePath,
    };
}

function buildCardNode(comp: DetectedComponent, binding?: ComponentTokenBinding): FigmaNodeSpec {
    return {
        id: `node-${comp.name}`,
        name: comp.name,
        type: 'COMPONENT',
        category: comp.category,
        syncPriority: comp.syncPriority,
        properties: {
            width: 320,
            height: 240,
            cornerRadius: 16,
            fills: [
                {
                    type: 'SOLID',
                    color: { ...AMC_COLORS.white, a: 0.8 },
                    visible: true,
                    opacity: 0.8,
                },
            ],
            effects: [
                {
                    type: 'DROP_SHADOW',
                    radius: 12,
                    color: { r: 0, g: 0, b: 0, a: 0.08 },
                    offset: { x: 0, y: 4 },
                    visible: true,
                },
            ],
            strokes: [{ type: 'SOLID', color: { ...AMC_COLORS.gold, a: 0.1 }, visible: true }],
            layoutMode: 'VERTICAL',
            paddingTop: 24,
            paddingRight: 24,
            paddingBottom: 24,
            paddingLeft: 24,
            itemSpacing: 12,
        },
        designTokens: appendBindingTokens(
            {
                fill: '--card',
                border: 'border-primary/10',
                radius: 'rounded-2xl',
                shadow: 'shadow-xl',
            },
            binding
        ),
        children: [],
        screenDescription: comp.screenDescription,
        sourceFilePath: comp.filePath,
    };
}

function buildGenericNode(comp: DetectedComponent, binding?: ComponentTokenBinding): FigmaNodeSpec {
    return {
        id: `node-${comp.name}`,
        name: comp.name,
        type: 'COMPONENT',
        category: comp.category,
        syncPriority: comp.syncPriority,
        properties: {
            width: 400,
            height: 200,
            cornerRadius: 8,
            fills: [{ type: 'SOLID', color: AMC_COLORS.white, visible: true, opacity: 1 }],
            layoutMode: 'VERTICAL',
            paddingTop: 16,
            paddingRight: 16,
            paddingBottom: 16,
            paddingLeft: 16,
            itemSpacing: 8,
        },
        designTokens: appendBindingTokens(
            {
                'text-primary': '--dark-plum',
            },
            binding
        ),
        children: [],
        screenDescription: comp.screenDescription,
        sourceFilePath: comp.filePath,
    };
}

function buildFigmaNode(
    comp: DetectedComponent,
    tokenBindingsByFile: Map<string, ComponentTokenBinding>
): FigmaNodeSpec {
    const binding = tokenBindingsByFile.get(comp.filePath);

    switch (comp.category) {
        case 'GlassPanel':
            return buildGlassPanelNode(comp);
        case 'Header':
        case 'Navigation':
            return buildHeaderNode(comp, binding);
        case 'Section':
            return buildSectionNode(comp, binding);
        case 'Card':
            return buildCardNode(comp, binding);
        default:
            return buildGenericNode(comp, binding);
    }
}

// ---------------------------------------------------------------------------
// Page grouping
// ---------------------------------------------------------------------------

function groupIntoPages(
    components: DetectedComponent[],
    tokenBindingsByFile: Map<string, ComponentTokenBinding>
): FigmaPageSpec[] {
    const pageMap = new Map<string, FigmaNodeSpec[]>();

    // Group pages by sync priority and category
    const pageNames: Record<string, string> = {
        critical: '01 — Critical Components',
        high: '02 — High Priority',
        medium: '03 — Medium Priority',
        low: '04 — Low Priority',
        pages: '05 — Page Screens',
    };

    for (const comp of components) {
        if (comp.syncPriority === 'skip') continue;

        const pageKey = comp.category === 'Page' ? 'pages' : comp.syncPriority;
        const pageName = pageNames[pageKey] ?? '99 — Other';
        const existing = pageMap.get(pageName) ?? [];
        existing.push(buildFigmaNode(comp, tokenBindingsByFile));
        pageMap.set(pageName, existing);
    }

    return [...pageMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, children]) => ({ name, children }));
}

// ---------------------------------------------------------------------------
// File finders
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

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<SyncManifest> {
    // Parse CLI args
    let fileKey = '';
    for (let i = 0; i < process.argv.length; i++) {
        if (process.argv[i] === '--file-key' && process.argv[i + 1]) {
            fileKey = process.argv[i + 1];
        }
    }
    if (!fileKey) {
        fileKey = process.env.FIGMA_FILE_KEY || `auto-${Date.now()}`;
    }

    // Find latest detection and token files
    const detectionFile = await findLatestFile(COMPONENTS_ROOT, 'detected-');
    let tokensFile: string | null = null;
    try {
        tokensFile = await findLatestFile(TOKENS_ROOT, 'normalized-');
    } catch {
        console.warn(
            '[sync_figma_nodes] No normalized tokens found — proceeding without token enrichment.'
        );
    }

    console.log(`[sync_figma_nodes] File key: ${fileKey}`);
    console.log(
        `[sync_figma_nodes] Detection input: ${path.relative(PROJECT_ROOT, detectionFile)}`
    );
    if (tokensFile) {
        console.log(`[sync_figma_nodes] Tokens input: ${path.relative(PROJECT_ROOT, tokensFile)}`);
    }

    // Load detection data
    const detectionRaw = await readFile(detectionFile, 'utf-8');
    const detection: DetectionResult = JSON.parse(detectionRaw);

    const tokenBindingsByFile = new Map<string, ComponentTokenBinding>();

    // Load token data (optional — parsed for component-level token enrichment)
    if (tokensFile) {
        const tokensRaw = await readFile(tokensFile, 'utf-8');
        const tokens = JSON.parse(tokensRaw) as NormalizedTokensFile;
        for (const binding of tokens.design_tokens?.componentBindings ?? []) {
            tokenBindingsByFile.set(binding.filePath, binding);
        }
    }

    // Build Figma pages from detected components
    const filteredComponents = detection.components.filter((c) => c.syncPriority !== 'skip');
    const pages = groupIntoPages(filteredComponents, tokenBindingsByFile);

    // Count stats
    const totalNodes = pages.reduce((sum, p) => sum + p.children.length, 0);
    const bySyncPriority: Record<string, number> = {};
    const byCategory: Record<string, number> = {};
    for (const page of pages) {
        for (const node of page.children) {
            bySyncPriority[node.syncPriority] = (bySyncPriority[node.syncPriority] ?? 0) + 1;
            byCategory[node.category] = (byCategory[node.category] ?? 0) + 1;
        }
    }

    const date = new Date().toISOString().slice(0, 10);
    const versionLabel = `[${date}] Synced — ${totalNodes} nodes from ${detection.sourceExtraction}`;

    const manifest: SyncManifest = {
        timestamp: new Date().toISOString(),
        fileKey,
        versionLabel,
        sourceDetection: path.relative(PROJECT_ROOT, detectionFile),
        sourceTokens: tokensFile ? path.relative(PROJECT_ROOT, tokensFile) : null,
        pages,
        stats: {
            totalNodes,
            totalPages: pages.length,
            bySyncPriority,
            byCategory,
        },
    };

    // Write output
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outputFile = path.join(OUTPUT_ROOT, `sync-manifest-${timestamp}.json`);

    if (isDryRun) {
        console.log(
            `[sync_figma_nodes] DRY RUN — would write to ${path.relative(PROJECT_ROOT, outputFile)}`
        );
    } else {
        await mkdir(OUTPUT_ROOT, { recursive: true });
        await writeFile(outputFile, JSON.stringify(manifest, null, 2), 'utf-8');
        console.log(`[sync_figma_nodes] Output: ${path.relative(PROJECT_ROOT, outputFile)}`);
    }

    console.log(`[sync_figma_nodes] Version: ${versionLabel}`);
    console.log(`[sync_figma_nodes] Pages: ${manifest.stats.totalPages}`);
    console.log(`[sync_figma_nodes] Nodes: ${manifest.stats.totalNodes}`);
    console.log(`[sync_figma_nodes] By priority: ${JSON.stringify(bySyncPriority)}`);
    console.log(`[sync_figma_nodes] By category: ${JSON.stringify(byCategory)}`);

    return manifest;
}

main().catch((err) => {
    console.error('[sync_figma_nodes] FATAL:', err);
    process.exit(1);
});

export type { FigmaNodeSpec, FigmaPageSpec, SyncManifest, FigmaFill, FigmaStroke, FigmaEffect };
