#!/usr/bin/env tsx

/**
 * run_figma_transform_script — Execute transform-figma.ts for layout, components, or full extraction.
 *
 * This wrapper adds:
 *   - Mode selection: layout (spacing/effects), components (component tree), full (everything)
 *   - File key filtering: only transform a specific synced file
 *   - JSON status output for pipeline chaining
 *
 * Usage:
 *   npx tsx internal/design/tooling/run-figma-transform-script.ts --file-key abc123
 *   npx tsx internal/design/tooling/run-figma-transform-script.ts --file-key abc123 --mode layout
 *   npx tsx internal/design/tooling/run-figma-transform-script.ts --mode components
 *   npx tsx internal/design/tooling/run-figma-transform-script.ts --dry-run
 */

import { readdir, readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const PROJECT_ROOT = process.cwd();
const FIGMA_DATA_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'figma-data');
const TOKENS_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'tokens');
const COMPONENTS_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'components');
const isDryRun = process.argv.includes('--dry-run');

type TransformMode = 'layout' | 'components' | 'full';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface TransformResult {
    status: 'success' | 'error' | 'dry-run';
    mode: TransformMode;
    fileKey: string | null;
    snapshotsProcessed: number;
    outputs: {
        colors?: number;
        typography?: number;
        spacing?: number;
        effects?: number;
        components?: number;
    };
    outputPaths: string[];
    errors: string[];
    timestamp: string;
}

// Re-use Figma types from transform-figma.ts (lightweight subset)
interface FigmaColor {
    r: number;
    g: number;
    b: number;
    a: number;
}
interface FigmaPaint {
    type: string;
    color?: FigmaColor;
    opacity?: number;
}
interface FigmaEffect {
    type: string;
    visible?: boolean;
    radius?: number;
    color?: FigmaColor;
    offset?: { x: number; y: number };
    spread?: number;
}
interface FigmaTypeStyle {
    fontFamily: string;
    fontWeight: number;
    fontSize: number;
    letterSpacing?: number;
    lineHeightPx?: number;
    lineHeightPercent?: number;
}
interface FigmaNode {
    id: string;
    name: string;
    type: string;
    children?: FigmaNode[];
    fills?: FigmaPaint[];
    strokes?: FigmaPaint[];
    effects?: FigmaEffect[];
    style?: FigmaTypeStyle;
    paddingLeft?: number;
    paddingRight?: number;
    paddingTop?: number;
    paddingBottom?: number;
    itemSpacing?: number;
    layoutMode?: string;
    cornerRadius?: number;
    absoluteBoundingBox?: { x: number; y: number; width: number; height: number };
    componentPropertyDefinitions?: Record<string, unknown>;
    description?: string;
}
interface FigmaStyleEntry {
    key: string;
    name: string;
    styleType: string;
}
interface FigmaComponentEntry {
    key: string;
    name: string;
    description?: string;
    componentSetId?: string;
}
interface FigmaFilePayload {
    name: string;
    lastModified: string;
    version: string;
    document: FigmaNode;
    styles?: Record<string, FigmaStyleEntry>;
    components?: Record<string, FigmaComponentEntry>;
    componentSets?: Record<string, FigmaComponentEntry>;
}

// Output token types
interface ColorToken {
    name: string;
    hex: string;
    rgba: string;
    opacity: number;
    source: string;
}
interface SpacingToken {
    name: string;
    value: number;
    context: string;
    source: string;
}
interface EffectToken {
    name: string;
    type: string;
    radius: number;
    color: string;
    offset: { x: number; y: number };
    spread: number;
    source: string;
}
interface TypographyToken {
    name: string;
    fontFamily: string;
    fontWeight: number;
    fontSize: number;
    lineHeight: string;
    letterSpacing: string;
    source: string;
}
interface ComponentDef {
    id: string;
    name: string;
    type: string;
    description: string;
    layout: {
        mode: string | null;
        padding: { top: number; right: number; bottom: number; left: number };
        itemSpacing: number | null;
        cornerRadius: number | number[] | null;
    };
    size: { width: number; height: number } | null;
    childCount: number;
    source: string;
}

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------

function parseArgs(): { fileKey: string | null; mode: TransformMode } {
    let fileKey: string | null = null;
    let mode: TransformMode = 'full';

    for (let i = 0; i < process.argv.length; i++) {
        if (process.argv[i] === '--file-key' && process.argv[i + 1]) {
            fileKey = process.argv[i + 1];
        }
        if (process.argv[i] === '--mode' && process.argv[i + 1]) {
            const m = process.argv[i + 1] as TransformMode;
            if (['layout', 'components', 'full'].includes(m)) {
                mode = m;
            }
        }
    }

    return { fileKey, mode };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function figmaColorToHex(c: FigmaColor): string {
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function figmaColorToRgba(c: FigmaColor, opacity: number): string {
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);
    return `rgba(${r}, ${g}, ${b}, ${Number(opacity.toFixed(2))})`;
}

function round(v: number, d = 2): number {
    return Number(v.toFixed(d));
}

function walkTree(node: FigmaNode, visitor: (n: FigmaNode) => void): void {
    visitor(node);
    if (node.children) for (const child of node.children) walkTree(child, visitor);
}

// ---------------------------------------------------------------------------
// Snapshot discovery
// ---------------------------------------------------------------------------

async function discoverSnapshots(
    fileKey: string | null
): Promise<Array<{ slug: string; filePath: string }>> {
    const results: Array<{ slug: string; filePath: string }> = [];
    let entries: string[];
    try {
        entries = await readdir(FIGMA_DATA_ROOT);
    } catch {
        return results;
    }

    for (const entry of entries) {
        const entryPath = path.join(FIGMA_DATA_ROOT, entry);
        const entryStats = await stat(entryPath);
        if (!entryStats.isDirectory()) continue;

        // Filter by file key if specified
        if (fileKey && !entry.includes(fileKey.slice(0, 8))) continue;

        const fileJsonPath = path.join(entryPath, 'file.json');
        try {
            await stat(fileJsonPath);
            results.push({ slug: entry, filePath: fileJsonPath });
        } catch {
            // No file.json — skip
        }
    }

    return results;
}

// ---------------------------------------------------------------------------
// Extractors (simplified from transform-figma.ts)
// ---------------------------------------------------------------------------

function extractColors(payload: FigmaFilePayload, source: string): ColorToken[] {
    const tokens: ColorToken[] = [];
    const seen = new Set<string>();

    walkTree(payload.document, (node) => {
        if (!node.fills || node.type === 'DOCUMENT' || node.type === 'CANVAS') return;
        for (const fill of node.fills) {
            if (fill.type === 'SOLID' && fill.color) {
                const hex = figmaColorToHex(fill.color);
                const opacity = fill.opacity ?? fill.color.a;
                const key = `${hex}::${round(opacity)}`;
                if (!seen.has(key)) {
                    seen.add(key);
                    tokens.push({
                        name: `auto/${node.name}`,
                        hex,
                        rgba: figmaColorToRgba(fill.color, opacity),
                        opacity: round(opacity),
                        source,
                    });
                }
            }
        }
    });
    return tokens;
}

function extractSpacing(payload: FigmaFilePayload, source: string): SpacingToken[] {
    const seen = new Map<number, SpacingToken>();
    walkTree(payload.document, (node) => {
        const values: Array<{ value: number; context: string }> = [];
        if (node.paddingTop && node.paddingTop > 0)
            values.push({ value: node.paddingTop, context: `padding-top @ ${node.name}` });
        if (node.paddingRight && node.paddingRight > 0)
            values.push({ value: node.paddingRight, context: `padding-right @ ${node.name}` });
        if (node.paddingBottom && node.paddingBottom > 0)
            values.push({ value: node.paddingBottom, context: `padding-bottom @ ${node.name}` });
        if (node.paddingLeft && node.paddingLeft > 0)
            values.push({ value: node.paddingLeft, context: `padding-left @ ${node.name}` });
        if (node.itemSpacing && node.itemSpacing > 0)
            values.push({ value: node.itemSpacing, context: `item-spacing @ ${node.name}` });
        for (const v of values) {
            if (!seen.has(v.value))
                seen.set(v.value, {
                    name: `space-${v.value}`,
                    value: v.value,
                    context: v.context,
                    source,
                });
        }
    });
    return Array.from(seen.values()).sort((a, b) => a.value - b.value);
}

function extractEffects(payload: FigmaFilePayload, source: string): EffectToken[] {
    const tokens: EffectToken[] = [];
    const seen = new Set<string>();
    walkTree(payload.document, (node) => {
        if (!node.effects) return;
        for (const eff of node.effects) {
            if (eff.visible === false) continue;
            const key = `${eff.type}::${eff.radius ?? 0}::${eff.color ? figmaColorToHex(eff.color) : 'none'}`;
            if (seen.has(key)) continue;
            seen.add(key);
            tokens.push({
                name: `auto/${node.name}`,
                type: eff.type,
                radius: eff.radius ?? 0,
                color: eff.color ? figmaColorToRgba(eff.color, eff.color.a) : 'none',
                offset: eff.offset ?? { x: 0, y: 0 },
                spread: eff.spread ?? 0,
                source,
            });
        }
    });
    return tokens;
}

function extractTypography(payload: FigmaFilePayload, source: string): TypographyToken[] {
    const tokens: TypographyToken[] = [];
    const seen = new Set<string>();
    walkTree(payload.document, (node) => {
        if (node.type !== 'TEXT' || !node.style) return;
        const s = node.style;
        const key = `${s.fontFamily}::${s.fontSize}::${s.fontWeight}`;
        if (seen.has(key)) return;
        seen.add(key);
        tokens.push({
            name: `auto/${node.name}`,
            fontFamily: s.fontFamily,
            fontWeight: s.fontWeight,
            fontSize: s.fontSize,
            lineHeight: s.lineHeightPx
                ? `${round(s.lineHeightPx)}px`
                : s.lineHeightPercent
                  ? `${round(s.lineHeightPercent)}%`
                  : 'normal',
            letterSpacing: s.letterSpacing ? `${round(s.letterSpacing)}px` : '0',
            source,
        });
    });
    return tokens;
}

function extractComponents(payload: FigmaFilePayload, source: string): ComponentDef[] {
    const defs: ComponentDef[] = [];
    walkTree(payload.document, (node) => {
        if (node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET') return;
        defs.push({
            id: node.id,
            name: node.name,
            type: node.type,
            description: node.description ?? '',
            layout: {
                mode: node.layoutMode ?? null,
                padding: {
                    top: node.paddingTop ?? 0,
                    right: node.paddingRight ?? 0,
                    bottom: node.paddingBottom ?? 0,
                    left: node.paddingLeft ?? 0,
                },
                itemSpacing: node.itemSpacing ?? null,
                cornerRadius: node.cornerRadius ?? null,
            },
            size: node.absoluteBoundingBox
                ? {
                      width: round(node.absoluteBoundingBox.width),
                      height: round(node.absoluteBoundingBox.height),
                  }
                : null,
            childCount: node.children?.length ?? 0,
            source,
        });
    });
    return defs;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<TransformResult> {
    const { fileKey, mode } = parseArgs();
    const timestamp = new Date().toISOString();

    console.log(`[run_figma_transform_script] Mode: ${mode}`);
    if (fileKey) console.log(`[run_figma_transform_script] File key filter: ${fileKey}`);

    const result: TransformResult = {
        status: isDryRun ? 'dry-run' : 'success',
        mode,
        fileKey,
        snapshotsProcessed: 0,
        outputs: {},
        outputPaths: [],
        errors: [],
        timestamp,
    };

    const snapshots = await discoverSnapshots(fileKey);

    if (snapshots.length === 0) {
        console.log(
            '[run_figma_transform_script] No Figma snapshots found. Run design:figma:sync first.'
        );
        result.status = 'error';
        result.errors.push('No snapshots found');
        return result;
    }

    if (isDryRun) {
        console.log(
            `[run_figma_transform_script] DRY RUN — would transform ${snapshots.length} snapshot(s)`
        );
        for (const s of snapshots) console.log(`  - ${s.slug}`);
        return result;
    }

    // Aggregate
    const allColors: ColorToken[] = [];
    const allTypography: TypographyToken[] = [];
    const allSpacing: SpacingToken[] = [];
    const allEffects: EffectToken[] = [];
    const allComponents: ComponentDef[] = [];

    for (const snapshot of snapshots) {
        try {
            const raw = await readFile(snapshot.filePath, 'utf-8');
            const payload = JSON.parse(raw) as FigmaFilePayload;
            const source = snapshot.slug;

            if (mode === 'layout' || mode === 'full') {
                allColors.push(...extractColors(payload, source));
                allSpacing.push(...extractSpacing(payload, source));
                allEffects.push(...extractEffects(payload, source));
                allTypography.push(...extractTypography(payload, source));
            }
            if (mode === 'components' || mode === 'full') {
                allComponents.push(...extractComponents(payload, source));
            }

            result.snapshotsProcessed++;
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            result.errors.push(`${snapshot.slug}: ${msg}`);
            console.error(`[run_figma_transform_script] Error processing ${snapshot.slug}: ${msg}`);
        }
    }

    // Write outputs
    await mkdir(TOKENS_ROOT, { recursive: true });
    await mkdir(COMPONENTS_ROOT, { recursive: true });

    const timestampSlug = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

    if (mode === 'layout' || mode === 'full') {
        const tokensFile = path.join(TOKENS_ROOT, `figma-tokens-${timestampSlug}.json`);
        await writeFile(
            tokensFile,
            JSON.stringify(
                {
                    generatedAt: timestamp,
                    mode,
                    colors: allColors,
                    typography: allTypography,
                    spacing: allSpacing,
                    effects: allEffects,
                },
                null,
                2
            ),
            'utf-8'
        );
        result.outputPaths.push(path.relative(PROJECT_ROOT, tokensFile));
        result.outputs.colors = allColors.length;
        result.outputs.typography = allTypography.length;
        result.outputs.spacing = allSpacing.length;
        result.outputs.effects = allEffects.length;
        console.log(
            `[run_figma_transform_script] Tokens: ${path.relative(PROJECT_ROOT, tokensFile)}`
        );
    }

    if (mode === 'components' || mode === 'full') {
        const compsFile = path.join(COMPONENTS_ROOT, `figma-components-${timestampSlug}.json`);
        await writeFile(
            compsFile,
            JSON.stringify(
                {
                    generatedAt: timestamp,
                    mode,
                    components: allComponents,
                },
                null,
                2
            ),
            'utf-8'
        );
        result.outputPaths.push(path.relative(PROJECT_ROOT, compsFile));
        result.outputs.components = allComponents.length;
        console.log(
            `[run_figma_transform_script] Components: ${path.relative(PROJECT_ROOT, compsFile)}`
        );
    }

    if (result.errors.length > 0) result.status = 'error';

    console.log(`[run_figma_transform_script] Status: ${result.status}`);
    console.log(`[run_figma_transform_script] Snapshots processed: ${result.snapshotsProcessed}`);
    console.log(`[run_figma_transform_script] Outputs: ${JSON.stringify(result.outputs)}`);

    return result;
}

main().catch((err) => {
    console.error('[run_figma_transform_script] FATAL:', err);
    process.exit(1);
});

export type { TransformResult, TransformMode };
