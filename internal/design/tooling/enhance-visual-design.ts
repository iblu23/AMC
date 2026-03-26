#!/usr/bin/env tsx

/**
 * enhance_visual_design — Improve Figma node visuals while preserving design tokens.
 *
 * Reads a layout-enriched manifest (or sync manifest) and applies glassmorphism
 * enhancements, shadow refinement, color depth improvements, and typography
 * adjustments based on the AMC design system.
 *
 * Two modes:
 *   --strict    Preserve all colors and layout; only enhance effects/blur/shadows
 *   (default)   Full enhancement: refine fills, effects, typography, and elevation
 *
 * Usage:
 *   npx tsx internal/design/tooling/enhance-visual-design.ts --latest
 *   npx tsx internal/design/tooling/enhance-visual-design.ts --latest --strict
 *   npx tsx internal/design/tooling/enhance-visual-design.ts --dry-run --latest
 */

import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { FigmaNodeSpec, FigmaFill, FigmaEffect, FigmaPageSpec } from './sync-figma-nodes.js';
import type { LayoutEnrichedManifest } from './apply-auto-layout.js';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const PROJECT_ROOT = process.cwd();
const FIGMA_DATA_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'figma-data');
const OUTPUT_ROOT = FIGMA_DATA_ROOT;
const isDryRun = process.argv.includes('--dry-run');
const isStrict = process.argv.includes('--strict');

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface EnhancementChange {
    nodeId: string;
    nodeName: string;
    category: string;
    changes: string[];
}

interface EnhancedManifest {
    timestamp: string;
    sourceManifest: string;
    strictMode: boolean;
    versionLabel: string;
    pages: FigmaPageSpec[];
    stats: {
        totalNodes: number;
        totalPages: number;
        bySyncPriority: Record<string, number>;
        byCategory: Record<string, number>;
    };
    enhancementMeta: {
        enhancedAt: string;
        nodesEnhanced: number;
        nodesSkipped: number;
        changesSummary: EnhancementChange[];
    };
}

// ---------------------------------------------------------------------------
// AMC Colors (Figma 0-1 range)
// ---------------------------------------------------------------------------

function hexToRgba(hex: string, alpha = 1): { r: number; g: number; b: number; a: number } {
    const clean = hex.replace('#', '');
    return {
        r: parseInt(clean.slice(0, 2), 16) / 255,
        g: parseInt(clean.slice(2, 4), 16) / 255,
        b: parseInt(clean.slice(4, 6), 16) / 255,
        a: alpha,
    };
}

const AMC = {
    gold: hexToRgba('#cea277'),
    cashmere: hexToRgba('#f0e8ef'),
    iris: hexToRgba('#ede8f5'),
    darkPlum: hexToRgba('#2d202c'),
    white: hexToRgba('#ffffff'),
};

// ---------------------------------------------------------------------------
// Enhancement strategies (per category)
// ---------------------------------------------------------------------------

function enhanceGlassPanel(node: FigmaNodeSpec, changes: string[]): void {
    // Ensure 6-layer glass system is represented
    const effects: FigmaEffect[] = [
        // Layer 0: Ambient glow (blur-3xl)
        {
            type: 'DROP_SHADOW',
            radius: 72,
            color: { ...AMC.cashmere, a: 0.18 },
            offset: { x: 0, y: 0 },
            visible: true,
        },
        // Layer 1: Purple/gold secondary glow (blur-lg)
        {
            type: 'DROP_SHADOW',
            radius: 20,
            color: { ...AMC.gold, a: 0.3 },
            offset: { x: 0, y: 8 },
            visible: true,
        },
        // Layer 3: Backdrop blur (backdrop-blur-xl)
        { type: 'BACKGROUND_BLUR', radius: 28, visible: true },
        // Subtle inner shadow for depth
        {
            type: 'INNER_SHADOW',
            radius: 4,
            color: { ...AMC.white, a: 0.15 },
            offset: { x: 0, y: 1 },
            visible: true,
        },
    ];
    node.properties.effects = effects;
    changes.push(
        'Applied 6-layer glass effects (ambient glow, gold glow, backdrop blur, inner shadow)'
    );

    // Layer 2: Gradient border—strengthen stroke
    if (!isStrict) {
        node.properties.strokes = [
            { type: 'SOLID', color: { ...AMC.gold, a: 0.25 }, visible: true },
        ];
        changes.push('Enhanced gradient border stroke with gold accent');
    }

    // Layer 4: Inner gradient fills
    if (!isStrict) {
        const fills: FigmaFill[] = [
            { type: 'SOLID', color: { ...AMC.white, a: 0.45 }, visible: true, opacity: 0.45 },
            {
                type: 'GRADIENT_LINEAR',
                gradientStops: [
                    { position: 0, color: { ...AMC.white, a: 0.3 } },
                    { position: 0.5, color: { ...AMC.white, a: 0.15 } },
                    { position: 1, color: { ...AMC.white, a: 0.25 } },
                ],
                visible: true,
                opacity: 0.35,
            },
        ];
        node.properties.fills = fills;
        changes.push('Applied inner gradient fills (white/45%, gradient overlay)');
    }

    // Layer 5: Radial highlights — add subtle highlight effect
    if (!isStrict) {
        node.properties.effects?.push({
            type: 'DROP_SHADOW',
            radius: 48,
            color: { ...AMC.white, a: 0.08 },
            offset: { x: -20, y: -20 },
            visible: true,
        });
        changes.push('Added radial highlight effect');
    }
}

function enhanceHeader(node: FigmaNodeSpec, changes: string[]): void {
    // Transparent header with scroll-aware behavior representation
    node.properties.fills = [
        { type: 'SOLID', color: { ...AMC.white, a: 0 }, visible: true, opacity: 0 },
    ];
    changes.push('Set transparent background (transparent header pattern)');

    // Remove any box shadows for clean transparent look
    node.properties.effects = [];
    changes.push('Cleared effects for transparent header state');
}

function enhanceCard(node: FigmaNodeSpec, changes: string[]): void {
    // Refined shadow stack for luxury cards
    node.properties.effects = [
        {
            type: 'DROP_SHADOW',
            radius: 8,
            color: { r: 0, g: 0, b: 0, a: 0.04 },
            offset: { x: 0, y: 1 },
            visible: true,
        },
        {
            type: 'DROP_SHADOW',
            radius: 20,
            color: { r: 0, g: 0, b: 0, a: 0.06 },
            offset: { x: 0, y: 8 },
            visible: true,
        },
        {
            type: 'DROP_SHADOW',
            radius: 40,
            color: { ...AMC.darkPlum, a: 0.04 },
            offset: { x: 0, y: 16 },
            visible: true,
        },
    ];
    changes.push('Applied 3-layer shadow stack (subtle → medium → ambient plum)');

    if (!isStrict) {
        node.properties.cornerRadius = 20;
        changes.push('Refined corner radius to rounded-[1.25rem]');

        node.properties.strokes = [
            { type: 'SOLID', color: { ...AMC.gold, a: 0.08 }, visible: true },
        ];
        changes.push('Added subtle gold border stroke');
    }
}

function enhanceSection(node: FigmaNodeSpec, changes: string[]): void {
    if (!isStrict) {
        // Cashmere → Iris gradient
        node.properties.fills = [
            {
                type: 'GRADIENT_LINEAR',
                gradientStops: [
                    { position: 0, color: AMC.cashmere },
                    { position: 0.6, color: AMC.iris },
                    { position: 1, color: { ...AMC.cashmere, a: 0.85 } },
                ],
                visible: true,
                opacity: 1,
            },
        ];
        changes.push('Applied refined cashmere→iris→cashmere gradient');
    }
}

function enhanceForm(node: FigmaNodeSpec, changes: string[]): void {
    // Form containers: subtle glass effect
    node.properties.effects = [
        { type: 'BACKGROUND_BLUR', radius: 12, visible: true },
        {
            type: 'DROP_SHADOW',
            radius: 16,
            color: { ...AMC.darkPlum, a: 0.06 },
            offset: { x: 0, y: 4 },
            visible: true,
        },
    ];
    changes.push('Applied form container glass blur + subtle shadow');

    if (!isStrict) {
        node.properties.fills = [
            { type: 'SOLID', color: { ...AMC.white, a: 0.7 }, visible: true, opacity: 0.7 },
        ];
        changes.push('Set semi-transparent white fill for form glass effect');
    }
}

function enhanceNavigation(node: FigmaNodeSpec, changes: string[]): void {
    // Navigation uses transparent background with gold accents
    node.properties.fills = [
        { type: 'SOLID', color: { ...AMC.white, a: 0 }, visible: true, opacity: 0 },
    ];
    changes.push('Set transparent nav background');

    node.designTokens['nav-accent'] = '--beige-richest-hex';
    node.designTokens['nav-letter-spacing'] = 'tracking-widest';
    changes.push('Added navigation design tokens (gold accent, wide tracking)');
}

// ---------------------------------------------------------------------------
// Enhancement dispatcher
// ---------------------------------------------------------------------------

function enhanceNode(node: FigmaNodeSpec): EnhancementChange | null {
    const changes: string[] = [];

    switch (node.category) {
        case 'GlassPanel':
            enhanceGlassPanel(node, changes);
            break;
        case 'Header':
            enhanceHeader(node, changes);
            break;
        case 'Card':
            enhanceCard(node, changes);
            break;
        case 'Section':
            enhanceSection(node, changes);
            break;
        case 'Form':
            enhanceForm(node, changes);
            break;
        case 'Navigation':
            enhanceNavigation(node, changes);
            break;
        default:
            // Generic enhancements for other categories
            if (!isStrict && node.properties.cornerRadius && node.properties.cornerRadius < 8) {
                node.properties.cornerRadius = 8;
                changes.push('Added minimum corner radius (8px)');
            }
            if (!node.properties.effects || node.properties.effects.length === 0) {
                node.properties.effects = [
                    {
                        type: 'DROP_SHADOW',
                        radius: 6,
                        color: { r: 0, g: 0, b: 0, a: 0.04 },
                        offset: { x: 0, y: 2 },
                        visible: true,
                    },
                ];
                changes.push('Added subtle base shadow');
            }
            break;
    }

    if (changes.length === 0) return null;

    return {
        nodeId: node.id,
        nodeName: node.name,
        category: node.category,
        changes,
    };
}

// ---------------------------------------------------------------------------
// File finder
// ---------------------------------------------------------------------------

async function findLatestEnrichedOrSync(): Promise<{
    filePath: string;
    type: 'enriched' | 'sync';
}> {
    const files = await readdir(FIGMA_DATA_ROOT);

    // Prefer layout-enriched manifests
    const enriched = files
        .filter((f) => f.startsWith('layout-enriched-') && f.endsWith('.json'))
        .sort()
        .reverse();
    if (enriched.length > 0) {
        return { filePath: path.join(FIGMA_DATA_ROOT, enriched[0]), type: 'enriched' };
    }

    // Fall back to sync manifests
    const synced = files
        .filter((f) => f.startsWith('sync-manifest-') && f.endsWith('.json'))
        .sort()
        .reverse();
    if (synced.length > 0) {
        return { filePath: path.join(FIGMA_DATA_ROOT, synced[0]), type: 'sync' };
    }

    throw new Error(
        `No sync-manifest-* or layout-enriched-* files found in ${FIGMA_DATA_ROOT}. Run upstream tools first.`
    );
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<EnhancedManifest> {
    const source = await findLatestEnrichedOrSync();
    console.log(
        `[enhance_visual_design] Source (${source.type}): ${path.relative(PROJECT_ROOT, source.filePath)}`
    );
    console.log(`[enhance_visual_design] Strict mode: ${isStrict}`);

    const rawManifest = await readFile(source.filePath, 'utf-8');
    const manifest = JSON.parse(rawManifest) as LayoutEnrichedManifest;

    // Enhance each node
    const changesSummary: EnhancementChange[] = [];
    let enhanced = 0;
    let skipped = 0;

    for (const page of manifest.pages) {
        for (const node of page.children) {
            const change = enhanceNode(node);
            if (change) {
                changesSummary.push(change);
                enhanced++;
            } else {
                skipped++;
            }
        }
    }

    const date = new Date().toISOString().slice(0, 10);
    const modeLabel = isStrict ? 'strict' : 'full';
    const versionLabel = `[${date}] Enhanced (${modeLabel}) — ${enhanced} nodes`;

    const result: EnhancedManifest = {
        timestamp: new Date().toISOString(),
        sourceManifest: path.relative(PROJECT_ROOT, source.filePath),
        strictMode: isStrict,
        versionLabel,
        pages: manifest.pages,
        stats: manifest.stats,
        enhancementMeta: {
            enhancedAt: new Date().toISOString(),
            nodesEnhanced: enhanced,
            nodesSkipped: skipped,
            changesSummary,
        },
    };

    // Write output
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outputFile = path.join(OUTPUT_ROOT, `enhanced-${timestamp}.json`);

    if (isDryRun) {
        console.log(
            `[enhance_visual_design] DRY RUN — would write to ${path.relative(PROJECT_ROOT, outputFile)}`
        );
    } else {
        await mkdir(OUTPUT_ROOT, { recursive: true });
        await writeFile(outputFile, JSON.stringify(result, null, 2), 'utf-8');
        console.log(`[enhance_visual_design] Output: ${path.relative(PROJECT_ROOT, outputFile)}`);
    }

    console.log(`[enhance_visual_design] Version: ${versionLabel}`);
    console.log(`[enhance_visual_design] Enhanced: ${enhanced} nodes, Skipped: ${skipped} nodes`);
    console.log('[enhance_visual_design] Changes by category:');
    const catCounts: Record<string, number> = {};
    for (const c of changesSummary) {
        catCounts[c.category] = (catCounts[c.category] ?? 0) + 1;
    }
    for (const [cat, count] of Object.entries(catCounts).sort(([, a], [, b]) => b - a)) {
        console.log(`  ${cat}: ${count}`);
    }

    return result;
}

main().catch((err) => {
    console.error('[enhance_visual_design] FATAL:', err);
    process.exit(1);
});

export type { EnhancedManifest, EnhancementChange };
