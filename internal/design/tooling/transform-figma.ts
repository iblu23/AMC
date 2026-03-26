#!/usr/bin/env tsx

/**
 * Figma → Design Tokens + Component Definitions transformer.
 *
 * Reads raw Figma file snapshots from internal/design/figma-data/
 * and writes simplified, LLM-readable outputs into:
 *   - internal/design/tokens/   (colors, typography, spacing, effects)
 *   - internal/design/components/ (component tree, variants, props)
 *
 * Run:
 *   npm run design:figma:transform        # generate outputs
 *   npm run design:figma:transform:dry    # preview without writing
 */

import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------

const FIGMA_DATA_ROOT = path.join(process.cwd(), 'internal', 'design', 'figma-data');
const TOKENS_ROOT = path.join(process.cwd(), 'internal', 'design', 'tokens');
const COMPONENTS_ROOT = path.join(process.cwd(), 'internal', 'design', 'components');
const isDryRun = process.argv.includes('--dry-run');

// ---------------------------------------------------------------------------
// Figma types (minimal subset)
// ---------------------------------------------------------------------------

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
    gradientStops?: Array<{ color: FigmaColor; position: number }>;
    blendMode?: string;
}

interface FigmaTypeStyle {
    fontFamily: string;
    fontPostScriptName?: string;
    fontWeight: number;
    fontSize: number;
    letterSpacing?: number;
    lineHeightPx?: number;
    lineHeightPercent?: number;
    lineHeightUnit?: string;
    textAlignHorizontal?: string;
    textDecoration?: string;
    textCase?: string;
    italic?: boolean;
    paragraphSpacing?: number;
}

interface FigmaEffect {
    type: string;
    visible?: boolean;
    radius?: number;
    color?: FigmaColor;
    offset?: { x: number; y: number };
    spread?: number;
    blendMode?: string;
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
    absoluteBoundingBox?: { x: number; y: number; width: number; height: number };
    paddingLeft?: number;
    paddingRight?: number;
    paddingTop?: number;
    paddingBottom?: number;
    itemSpacing?: number;
    layoutMode?: string;
    primaryAxisSizingMode?: string;
    counterAxisSizingMode?: string;
    primaryAxisAlignItems?: string;
    counterAxisAlignItems?: string;
    cornerRadius?: number;
    rectangleCornerRadii?: number[];
    opacity?: number;
    visible?: boolean;
    componentPropertyDefinitions?: Record<string, unknown>;
    overrides?: unknown[];
    description?: string;
}

interface FigmaStyleEntry {
    key: string;
    name: string;
    styleType: string;
    description?: string;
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

// ---------------------------------------------------------------------------
// Output types
// ---------------------------------------------------------------------------

interface ColorToken {
    name: string;
    hex: string;
    rgba: string;
    opacity: number;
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

interface ComponentDefinition {
    id: string;
    name: string;
    type: string;
    description: string;
    variants: string[];
    properties: Record<string, unknown>;
    layout: {
        mode: string | null;
        padding: { top: number; right: number; bottom: number; left: number };
        itemSpacing: number | null;
        cornerRadius: number | number[] | null;
    };
    size: { width: number; height: number } | null;
    children: ComponentChildSummary[];
    source: string;
}

interface ComponentChildSummary {
    name: string;
    type: string;
    childCount: number;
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

function round(value: number, decimals = 2): number {
    return Number(value.toFixed(decimals));
}

async function ensureDir(dir: string): Promise<void> {
    await mkdir(dir, { recursive: true });
}

async function writeJson(filePath: string, value: unknown): Promise<void> {
    await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function writeMd(filePath: string, content: string): Promise<void> {
    await writeFile(filePath, content, 'utf8');
}

// ---------------------------------------------------------------------------
// Discovery: find all synced file.json snapshots
// ---------------------------------------------------------------------------

interface SnapshotInfo {
    slug: string;
    filePath: string;
}

async function discoverSnapshots(): Promise<SnapshotInfo[]> {
    const results: SnapshotInfo[] = [];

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

        const fileJsonPath = path.join(entryPath, 'file.json');
        try {
            await stat(fileJsonPath);
            results.push({ slug: entry, filePath: fileJsonPath });
        } catch {
            // No file.json in this directory — skip
        }
    }

    return results;
}

// ---------------------------------------------------------------------------
// Extraction: colors
// ---------------------------------------------------------------------------

function extractColors(payload: FigmaFilePayload, source: string): ColorToken[] {
    const tokens: ColorToken[] = [];
    const seen = new Set<string>();

    // From styles map
    if (payload.styles) {
        for (const [id, entry] of Object.entries(payload.styles)) {
            if (entry.styleType !== 'FILL') continue;

            // Walk document to find the node that defines this style
            const node = findNodeById(payload.document, id);
            if (!node?.fills) continue;

            for (const fill of node.fills) {
                if (fill.type === 'SOLID' && fill.color) {
                    const hex = figmaColorToHex(fill.color);
                    const opacity = fill.opacity ?? fill.color.a;
                    const key = `${entry.name}::${hex}`;

                    if (!seen.has(key)) {
                        seen.add(key);
                        tokens.push({
                            name: entry.name,
                            hex,
                            rgba: figmaColorToRgba(fill.color, opacity),
                            opacity: round(opacity),
                            source,
                        });
                    }
                }
            }
        }
    }

    // Fallback: walk the tree for unique solid fills on named nodes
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

// ---------------------------------------------------------------------------
// Extraction: typography
// ---------------------------------------------------------------------------

function extractTypography(payload: FigmaFilePayload, source: string): TypographyToken[] {
    const tokens: TypographyToken[] = [];
    const seen = new Set<string>();

    // From styles map
    if (payload.styles) {
        for (const [id, entry] of Object.entries(payload.styles)) {
            if (entry.styleType !== 'TEXT') continue;

            const node = findNodeById(payload.document, id);
            if (!node?.style) continue;

            const s = node.style;
            const key = `${entry.name}::${s.fontFamily}::${s.fontSize}::${s.fontWeight}`;

            if (!seen.has(key)) {
                seen.add(key);
                tokens.push({
                    name: entry.name,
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
            }
        }
    }

    // Fallback: walk TEXT nodes
    walkTree(payload.document, (node) => {
        if (node.type !== 'TEXT' || !node.style) return;

        const s = node.style;
        const key = `${s.fontFamily}::${s.fontSize}::${s.fontWeight}`;

        if (!seen.has(key)) {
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
        }
    });

    return tokens;
}

// ---------------------------------------------------------------------------
// Extraction: spacing
// ---------------------------------------------------------------------------

function extractSpacing(payload: FigmaFilePayload, source: string): SpacingToken[] {
    const seen = new Map<number, SpacingToken>();

    walkTree(payload.document, (node) => {
        const values: Array<{ value: number; context: string }> = [];

        if (node.paddingTop != null && node.paddingTop > 0) {
            values.push({ value: node.paddingTop, context: `padding-top @ ${node.name}` });
        }
        if (node.paddingRight != null && node.paddingRight > 0) {
            values.push({ value: node.paddingRight, context: `padding-right @ ${node.name}` });
        }
        if (node.paddingBottom != null && node.paddingBottom > 0) {
            values.push({ value: node.paddingBottom, context: `padding-bottom @ ${node.name}` });
        }
        if (node.paddingLeft != null && node.paddingLeft > 0) {
            values.push({ value: node.paddingLeft, context: `padding-left @ ${node.name}` });
        }
        if (node.itemSpacing != null && node.itemSpacing > 0) {
            values.push({ value: node.itemSpacing, context: `item-spacing @ ${node.name}` });
        }

        for (const v of values) {
            if (!seen.has(v.value)) {
                seen.set(v.value, {
                    name: `space-${v.value}`,
                    value: v.value,
                    context: v.context,
                    source,
                });
            }
        }
    });

    return Array.from(seen.values()).sort((a, b) => a.value - b.value);
}

// ---------------------------------------------------------------------------
// Extraction: effects
// ---------------------------------------------------------------------------

function extractEffects(payload: FigmaFilePayload, source: string): EffectToken[] {
    const tokens: EffectToken[] = [];
    const seen = new Set<string>();

    // From styles map
    if (payload.styles) {
        for (const [id, entry] of Object.entries(payload.styles)) {
            if (entry.styleType !== 'EFFECT') continue;

            const node = findNodeById(payload.document, id);
            if (!node?.effects) continue;

            for (const eff of node.effects) {
                if (eff.visible === false) continue;

                const key = `${entry.name}::${eff.type}::${eff.radius ?? 0}`;
                if (seen.has(key)) continue;
                seen.add(key);

                tokens.push({
                    name: entry.name,
                    type: eff.type,
                    radius: eff.radius ?? 0,
                    color: eff.color ? figmaColorToRgba(eff.color, eff.color.a) : 'none',
                    offset: eff.offset ?? { x: 0, y: 0 },
                    spread: eff.spread ?? 0,
                    source,
                });
            }
        }
    }

    // Fallback: walk for effects on named nodes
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

// ---------------------------------------------------------------------------
// Extraction: components
// ---------------------------------------------------------------------------

function extractComponents(payload: FigmaFilePayload, source: string): ComponentDefinition[] {
    const definitions: ComponentDefinition[] = [];
    const componentMeta = payload.components ?? {};
    const componentSetMeta = payload.componentSets ?? {};

    // Build set-id → variant-names map
    const setVariants = new Map<string, string[]>();
    for (const [, meta] of Object.entries(componentMeta)) {
        if (meta.componentSetId) {
            const existing = setVariants.get(meta.componentSetId) ?? [];
            existing.push(meta.name);
            setVariants.set(meta.componentSetId, existing);
        }
    }

    walkTree(payload.document, (node) => {
        if (node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET') return;

        const meta =
            node.type === 'COMPONENT_SET' ? componentSetMeta[node.id] : componentMeta[node.id];

        const variants = node.type === 'COMPONENT_SET' ? (setVariants.get(node.id) ?? []) : [];

        definitions.push({
            id: node.id,
            name: meta?.name ?? node.name,
            type: node.type,
            description: meta?.description ?? node.description ?? '',
            variants,
            properties: (node.componentPropertyDefinitions as Record<string, unknown>) ?? {},
            layout: {
                mode: node.layoutMode ?? null,
                padding: {
                    top: node.paddingTop ?? 0,
                    right: node.paddingRight ?? 0,
                    bottom: node.paddingBottom ?? 0,
                    left: node.paddingLeft ?? 0,
                },
                itemSpacing: node.itemSpacing ?? null,
                cornerRadius: node.rectangleCornerRadii ?? node.cornerRadius ?? null,
            },
            size: node.absoluteBoundingBox
                ? {
                      width: round(node.absoluteBoundingBox.width),
                      height: round(node.absoluteBoundingBox.height),
                  }
                : null,
            children: (node.children ?? []).map((child) => ({
                name: child.name,
                type: child.type,
                childCount: child.children?.length ?? 0,
            })),
            source,
        });
    });

    return definitions;
}

// ---------------------------------------------------------------------------
// Tree utilities
// ---------------------------------------------------------------------------

function walkTree(node: FigmaNode, visitor: (n: FigmaNode) => void): void {
    visitor(node);
    if (node.children) {
        for (const child of node.children) {
            walkTree(child, visitor);
        }
    }
}

function findNodeById(root: FigmaNode, id: string): FigmaNode | null {
    if (root.id === id) return root;
    if (root.children) {
        for (const child of root.children) {
            const found = findNodeById(child, id);
            if (found) return found;
        }
    }
    return null;
}

// ---------------------------------------------------------------------------
// Markdown generators (LLM-friendly)
// ---------------------------------------------------------------------------

function colorsToMarkdown(colors: ColorToken[]): string {
    const lines = [
        '# Color Tokens',
        '',
        'Auto-generated from Figma. Do not edit manually.',
        '',
        '| Name | Hex | RGBA | Opacity | Source |',
        '| ---- | --- | ---- | ------- | ------ |',
    ];

    for (const c of colors) {
        lines.push(`| ${c.name} | \`${c.hex}\` | \`${c.rgba}\` | ${c.opacity} | ${c.source} |`);
    }

    lines.push('');
    return lines.join('\n');
}

function typographyToMarkdown(tokens: TypographyToken[]): string {
    const lines = [
        '# Typography Tokens',
        '',
        'Auto-generated from Figma. Do not edit manually.',
        '',
        '| Name | Font | Weight | Size | Line Height | Letter Spacing | Source |',
        '| ---- | ---- | ------ | ---- | ----------- | -------------- | ------ |',
    ];

    for (const t of tokens) {
        lines.push(
            `| ${t.name} | ${t.fontFamily} | ${t.fontWeight} | ${t.fontSize}px | ${t.lineHeight} | ${t.letterSpacing} | ${t.source} |`
        );
    }

    lines.push('');
    return lines.join('\n');
}

function spacingToMarkdown(tokens: SpacingToken[]): string {
    const lines = [
        '# Spacing Tokens',
        '',
        'Auto-generated from Figma. Do not edit manually.',
        '',
        '| Token | Value (px) | First Seen | Source |',
        '| ----- | ---------- | ---------- | ------ |',
    ];

    for (const s of tokens) {
        lines.push(`| ${s.name} | ${s.value} | ${s.context} | ${s.source} |`);
    }

    lines.push('');
    return lines.join('\n');
}

function effectsToMarkdown(tokens: EffectToken[]): string {
    const lines = [
        '# Effect Tokens',
        '',
        'Auto-generated from Figma. Do not edit manually.',
        '',
        '| Name | Type | Radius | Color | Offset | Spread | Source |',
        '| ---- | ---- | ------ | ----- | ------ | ------ | ------ |',
    ];

    for (const e of tokens) {
        lines.push(
            `| ${e.name} | ${e.type} | ${e.radius} | \`${e.color}\` | ${e.offset.x},${e.offset.y} | ${e.spread} | ${e.source} |`
        );
    }

    lines.push('');
    return lines.join('\n');
}

function componentsToMarkdown(defs: ComponentDefinition[]): string {
    const lines = [
        '# Component Definitions',
        '',
        'Auto-generated from Figma. Do not edit manually.',
        '',
    ];

    for (const d of defs) {
        lines.push(`## ${d.name}`);
        lines.push('');
        if (d.description) {
            lines.push(`> ${d.description}`);
            lines.push('');
        }
        lines.push(`- **Type**: ${d.type}`);
        lines.push(`- **ID**: \`${d.id}\``);
        if (d.size) {
            lines.push(`- **Size**: ${d.size.width} x ${d.size.height}`);
        }
        if (d.layout.mode) {
            lines.push(`- **Layout**: ${d.layout.mode}`);
            lines.push(
                `- **Padding**: ${d.layout.padding.top} ${d.layout.padding.right} ${d.layout.padding.bottom} ${d.layout.padding.left}`
            );
            if (d.layout.itemSpacing != null) {
                lines.push(`- **Item Spacing**: ${d.layout.itemSpacing}`);
            }
        }
        if (d.layout.cornerRadius != null) {
            const cr = Array.isArray(d.layout.cornerRadius)
                ? d.layout.cornerRadius.join(', ')
                : String(d.layout.cornerRadius);
            lines.push(`- **Corner Radius**: ${cr}`);
        }
        if (d.variants.length > 0) {
            lines.push(`- **Variants**: ${d.variants.join(', ')}`);
        }
        if (Object.keys(d.properties).length > 0) {
            lines.push(`- **Properties**: \`${JSON.stringify(d.properties)}\``);
        }
        if (d.children.length > 0) {
            lines.push('- **Children**:');
            for (const ch of d.children) {
                lines.push(`  - ${ch.name} (${ch.type}, ${ch.childCount} children)`);
            }
        }
        lines.push(`- **Source**: ${d.source}`);
        lines.push('');
    }

    return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
    const snapshots = await discoverSnapshots();

    if (snapshots.length === 0) {
        process.stdout.write(
            'No Figma snapshots found in internal/design/figma-data/.\nRun `npm run design:figma:sync` first.\n'
        );
        return;
    }

    if (isDryRun) {
        process.stdout.write('Figma transform dry run\n');
        process.stdout.write(`Found ${snapshots.length} snapshot(s):\n`);
        for (const s of snapshots) {
            process.stdout.write(`  - ${s.slug}\n`);
        }
        process.stdout.write('Output directories:\n');
        process.stdout.write(`  tokens/     → ${path.relative(process.cwd(), TOKENS_ROOT)}\n`);
        process.stdout.write(`  components/ → ${path.relative(process.cwd(), COMPONENTS_ROOT)}\n`);
        return;
    }

    // Aggregate tokens across all snapshots
    const allColors: ColorToken[] = [];
    const allTypography: TypographyToken[] = [];
    const allSpacing: SpacingToken[] = [];
    const allEffects: EffectToken[] = [];
    const allComponents: ComponentDefinition[] = [];

    for (const snapshot of snapshots) {
        const raw = await readFile(snapshot.filePath, 'utf8');
        const payload = JSON.parse(raw) as FigmaFilePayload;
        const source = snapshot.slug;

        allColors.push(...extractColors(payload, source));
        allTypography.push(...extractTypography(payload, source));
        allSpacing.push(...extractSpacing(payload, source));
        allEffects.push(...extractEffects(payload, source));
        allComponents.push(...extractComponents(payload, source));
    }

    // Write tokens
    await ensureDir(TOKENS_ROOT);
    await writeJson(path.join(TOKENS_ROOT, 'colors.json'), allColors);
    await writeMd(path.join(TOKENS_ROOT, 'colors.md'), colorsToMarkdown(allColors));
    await writeJson(path.join(TOKENS_ROOT, 'typography.json'), allTypography);
    await writeMd(path.join(TOKENS_ROOT, 'typography.md'), typographyToMarkdown(allTypography));
    await writeJson(path.join(TOKENS_ROOT, 'spacing.json'), allSpacing);
    await writeMd(path.join(TOKENS_ROOT, 'spacing.md'), spacingToMarkdown(allSpacing));
    await writeJson(path.join(TOKENS_ROOT, 'effects.json'), allEffects);
    await writeMd(path.join(TOKENS_ROOT, 'effects.md'), effectsToMarkdown(allEffects));

    // Write components
    await ensureDir(COMPONENTS_ROOT);
    await writeJson(path.join(COMPONENTS_ROOT, 'components.json'), allComponents);
    await writeMd(path.join(COMPONENTS_ROOT, 'components.md'), componentsToMarkdown(allComponents));

    // Write combined design context (single-file LLM reference)
    const designContext = [
        '# AMC Design Context (Figma-derived)',
        '',
        `Generated: ${new Date().toISOString()}`,
        `Sources: ${snapshots.map((s) => s.slug).join(', ')}`,
        '',
        '---',
        '',
        colorsToMarkdown(allColors),
        '---',
        '',
        typographyToMarkdown(allTypography),
        '---',
        '',
        spacingToMarkdown(allSpacing),
        '---',
        '',
        effectsToMarkdown(allEffects),
        '---',
        '',
        componentsToMarkdown(allComponents),
    ].join('\n');

    await writeMd(
        path.join(process.cwd(), 'internal', 'design', 'DESIGN_CONTEXT.md'),
        designContext
    );

    // Summary
    process.stdout.write(`Transformed ${snapshots.length} snapshot(s):\n`);
    process.stdout.write(`  Colors:     ${allColors.length}\n`);
    process.stdout.write(`  Typography: ${allTypography.length}\n`);
    process.stdout.write(`  Spacing:    ${allSpacing.length}\n`);
    process.stdout.write(`  Effects:    ${allEffects.length}\n`);
    process.stdout.write(`  Components: ${allComponents.length}\n`);
    process.stdout.write('\nOutputs:\n');
    process.stdout.write(`  ${path.relative(process.cwd(), TOKENS_ROOT)}/\n`);
    process.stdout.write(`  ${path.relative(process.cwd(), COMPONENTS_ROOT)}/\n`);
    process.stdout.write('  internal/design/DESIGN_CONTEXT.md\n');
}

main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
});
