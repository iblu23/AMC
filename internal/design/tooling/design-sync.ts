#!/usr/bin/env tsx

/**
 * design_sync — Export the AMC design pipeline into a plugin-friendly figma-ui.json.
 *
 * This script bridges the existing extraction/normalize/detect/layout/enhance pipeline
 * with a local Figma plugin workflow. It reads the latest enriched manifest, resolves
 * token metadata and simple Storybook variants, then writes:
 *   - internal/design/figma-data/figma-ui-{timestamp}.json
 *   - internal/design/figma-data/figma-ui.json
 *
 * Optional local server mode exposes the latest document at /figma-data so a Figma
 * plugin can fetch it directly without MCP/Stitch.
 *
 * Usage:
 *   npx tsx internal/design/tooling/design-sync.ts --latest
 *   npx tsx internal/design/tooling/design-sync.ts --serve --port 3333
 *   npx tsx internal/design/tooling/design-sync.ts --input internal/design/figma-data/enhanced-*.json
 */

import express from 'express';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { mapTailwindToTokens } from '../tokenMapper.js';
import type { ExtractionResult, StorybookStory } from './extract-ui-from-code.js';
import type { DetectionResult, DetectedComponent } from './detect-components.js';
import type { NormalizedOutput, ColorToken, TypographyToken } from './normalize-design-tokens.js';
import type {
    SyncManifest,
    FigmaNodeSpec,
    FigmaFill,
    FigmaStroke,
    FigmaEffect,
} from './sync-figma-nodes.js';
import type { LayoutEnrichedManifest } from './apply-auto-layout.js';
import type { EnhancedManifest } from './enhance-visual-design.js';

const PROJECT_ROOT = process.cwd();
const FIGMA_DATA_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'figma-data');

const isDryRun = process.argv.includes('--dry-run');
const useLatest = process.argv.includes('--latest') || !process.argv.includes('--input');
const shouldServe = process.argv.includes('--serve');

function readArgValue(flag: string): string | null {
    const index = process.argv.indexOf(flag);
    if (index === -1 || index + 1 >= process.argv.length) {
        return null;
    }

    return process.argv[index + 1];
}

const explicitInput = readArgValue('--input');
const outputOverride = readArgValue('--output');
const port = Number.parseInt(readArgValue('--port') ?? '3333', 10);

type ExportSourceManifest = SyncManifest | LayoutEnrichedManifest | EnhancedManifest;

interface TokenPaintDefinition {
    token: string;
    figmaName: string;
    aliases: string[];
    hex?: string;
    gradient?: {
        type: 'LINEAR';
        stops: Array<{
            position: number;
            hex: string;
        }>;
    };
}

interface TokenTextDefinition {
    token: string;
    figmaName: string;
    aliases: string[];
    fontFamily: string;
    fontStyle: string;
    fontSize: number;
    lineHeightPx: number;
    letterSpacing?: number;
}

interface TokenRadiusDefinition {
    token: string;
    value: number;
}

interface FigmaUiLayout {
    direction: 'HORIZONTAL' | 'VERTICAL' | 'NONE';
    padding: [number, number];
    gap: number;
    alignPrimary: 'MIN' | 'MAX' | 'CENTER' | 'SPACE_BETWEEN';
    alignCounter: 'MIN' | 'MAX' | 'CENTER' | 'BASELINE';
    wrap: 'NO_WRAP' | 'WRAP';
}

interface FigmaUiStyles {
    fill?: string;
    fillFallback?: TokenPaintDefinition;
    stroke?: string;
    strokeFallback?: TokenPaintDefinition;
    textFill?: string;
    textFillFallback?: TokenPaintDefinition;
    radius?: string;
    radiusFallback?: number;
    typography?: string;
    typographyFallback?: TokenTextDefinition;
    effects?: FigmaEffect[];
}

interface FigmaUiChild {
    type: 'TEXT' | 'FRAME' | 'RECTANGLE';
    name?: string;
    content?: string;
    style?: string;
    styleFallback?: TokenTextDefinition;
    fills?: FigmaFill[];
    strokes?: FigmaStroke[];
    effects?: FigmaEffect[];
    layout?: FigmaUiLayout;
    styles?: FigmaUiStyles;
    children?: FigmaUiChild[];
}

interface FigmaUiVariant {
    name: string;
    source: 'storybook' | 'manifest';
    sourceFilePath: string;
    category: string;
    layout: FigmaUiLayout;
    styles: FigmaUiStyles;
    tokenBindings: {
        colors: string[];
        spacing: string[];
        radius: string[];
        typography: string[];
    };
    children: FigmaUiChild[];
}

interface FigmaUiComponentSet {
    type: 'COMPONENT_SET';
    name: string;
    category: string;
    sourceFilePath: string;
    nodeId: string;
    variants: FigmaUiVariant[];
}

interface FigmaUiDocument {
    version: '1.0';
    timestamp: string;
    versionLabel: string;
    sourceManifest: string;
    mode: 'plugin';
    tokens: {
        paintStyles: TokenPaintDefinition[];
        textStyles: TokenTextDefinition[];
        radius: TokenRadiusDefinition[];
    };
    components: FigmaUiComponentSet[];
    stats: {
        totalComponents: number;
        totalVariants: number;
    };
}

interface StoryVariantDefinition {
    name: string;
    className: string;
    content: string;
}

const DEFAULT_PAINT_TOKENS: TokenPaintDefinition[] = [
    {
        token: 'color.primary',
        figmaName: 'Primary/Default',
        aliases: ['--primary', '--dark-plum', 'text-primary', 'bg-primary'],
        hex: '#2d202c',
    },
    {
        token: 'color.secondary',
        figmaName: 'Background/Light',
        aliases: ['--beige-cashmere-hex', 'bg-secondary'],
        hex: '#f0e8ef',
    },
    {
        token: 'color.accent',
        figmaName: 'Primary/Gold',
        aliases: ['--beige-richest-hex', '--beige-richest-rgb'],
        hex: '#cea277',
    },
    {
        token: 'color.onPrimary',
        figmaName: 'Text/OnPrimary',
        aliases: ['text-white'],
        hex: '#ffffff',
    },
    {
        token: 'color.gradient.purple',
        figmaName: 'UNMAPPED',
        aliases: ['bg-gradient-purple'],
        gradient: {
            type: 'LINEAR',
            stops: [
                { position: 0, hex: '#9b7ba8' },
                { position: 1, hex: '#6f4d7c' },
            ],
        },
    },
];

const DEFAULT_TEXT_TOKENS: TokenTextDefinition[] = [
    {
        token: 'typography.button',
        figmaName: 'Typography/Button',
        aliases: ['button', 'text-base'],
        fontFamily: 'Inter',
        fontStyle: 'Semi Bold',
        fontSize: 16,
        lineHeightPx: 24,
        letterSpacing: 0.4,
    },
    {
        token: 'typography.lg',
        figmaName: 'Typography/Large',
        aliases: ['text-xl'],
        fontFamily: 'Inter',
        fontStyle: 'Semi Bold',
        fontSize: 20,
        lineHeightPx: 28,
        letterSpacing: 0.2,
    },
];

const DEFAULT_RADIUS_TOKENS: TokenRadiusDefinition[] = [
    { token: 'radius.full', value: 9999 },
    { token: 'radius.lg', value: 8 },
    { token: 'radius.xl', value: 16 },
];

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
};

function projectRelative(filePath: string): string {
    return path.relative(PROJECT_ROOT, filePath).replace(/\\/g, '/');
}

function resolveProjectFile(relativeOrAbsolute: string): string {
    if (path.isAbsolute(relativeOrAbsolute)) {
        return relativeOrAbsolute;
    }

    return path.join(PROJECT_ROOT, relativeOrAbsolute);
}

async function readJsonFile<T>(filePath: string): Promise<T> {
    const raw = await readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
}

async function findLatestFile(root: string, prefixes: string[]): Promise<string> {
    const files = await readdir(root);
    const matches = files
        .filter((fileName) => prefixes.some((prefix) => fileName.startsWith(prefix)))
        .filter((fileName) => fileName.endsWith('.json'))
        .sort();

    if (matches.length === 0) {
        throw new Error(
            `No manifest files found in ${root} for prefixes ${prefixes.join(', ')}. Run the upstream pipeline first.`
        );
    }

    return path.join(root, matches[matches.length - 1]);
}

function splitClasses(className: string): string[] {
    return className
        .split(/\s+/)
        .map((value) => value.trim())
        .filter(Boolean);
}

function humanizeName(input: string): string {
    return input
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function resolveSpacing(token: string): number {
    if (token === 'px') {
        return 1;
    }

    return TW_SPACING[token] ?? 0;
}

function extractAxisPadding(classes: string[], prefix: 'x' | 'y'): number {
    for (const className of classes) {
        const match = className.match(new RegExp(`^p${prefix}-(\\S+)$`));
        if (match?.[1]) {
            return resolveSpacing(match[1]);
        }
    }

    return 0;
}

function extractUniformPadding(classes: string[]): number {
    for (const className of classes) {
        const match = className.match(/^p-(\S+)$/);
        if (match?.[1]) {
            return resolveSpacing(match[1]);
        }
    }

    return 0;
}

function extractGap(classes: string[]): number {
    for (const className of classes) {
        const match = className.match(/^(?:gap|space-[xy])-(\S+)$/);
        if (match?.[1]) {
            return resolveSpacing(match[1]);
        }
    }

    return 8;
}

function detectDirection(classes: string[]): FigmaUiLayout['direction'] {
    if (classes.includes('flex-col') || classes.includes('space-y-2')) {
        return 'VERTICAL';
    }

    if (
        classes.includes('flex-row') ||
        classes.includes('inline-flex') ||
        classes.includes('flex')
    ) {
        return 'HORIZONTAL';
    }

    return 'HORIZONTAL';
}

function buildLayout(classes: string[], fallbackNode: FigmaNodeSpec): FigmaUiLayout {
    const uniform = extractUniformPadding(classes);
    const paddingY =
        extractAxisPadding(classes, 'y') || uniform || fallbackNode.properties.paddingTop || 16;
    const paddingX =
        extractAxisPadding(classes, 'x') || uniform || fallbackNode.properties.paddingLeft || 24;

    return {
        direction: detectDirection(classes) || fallbackNode.properties.layoutMode || 'HORIZONTAL',
        padding: [paddingY, paddingX],
        gap: extractGap(classes) || fallbackNode.properties.itemSpacing || 8,
        alignPrimary: 'CENTER',
        alignCounter: 'CENTER',
        wrap: (fallbackNode.designTokens['_layoutWrap'] as 'NO_WRAP' | 'WRAP') || 'NO_WRAP',
    };
}

function buildFallbackTextStyle(
    token: string,
    normalized: NormalizedOutput | null
): TokenTextDefinition {
    const normalizedTypography = normalized?.design_tokens.typography ?? [];
    const match = normalizedTypography.find(
        (item) => item.name === token || item.figmaName === token
    );

    if (match) {
        return mapTypographyToken(match, token);
    }

    return DEFAULT_TEXT_TOKENS.find((item) => item.token === token) ?? DEFAULT_TEXT_TOKENS[0];
}

function mapTypographyToken(token: TypographyToken, fallbackToken: string): TokenTextDefinition {
    const fontSize = Number.parseFloat(token.fontSize) * (token.fontSize.endsWith('rem') ? 16 : 1);
    const lineHeightPx =
        Number.parseFloat(token.lineHeight) * (token.lineHeight.endsWith('rem') ? 16 : 1);

    return {
        token: fallbackToken,
        figmaName: token.figmaName,
        aliases: [token.name, token.figmaName],
        fontFamily: 'Inter',
        fontStyle: Number.parseInt(token.fontWeight, 10) >= 600 ? 'Semi Bold' : 'Regular',
        fontSize: Number.isFinite(fontSize) ? fontSize : 16,
        lineHeightPx: Number.isFinite(lineHeightPx) ? lineHeightPx : 24,
        letterSpacing: Number.parseFloat(token.letterSpacing) || 0,
    };
}

function deriveTextToken(classes: string[]): string {
    if (classes.includes('text-xl')) {
        return 'typography.lg';
    }

    return 'typography.button';
}

function resolvePaintToken(token: string): TokenPaintDefinition | undefined {
    return DEFAULT_PAINT_TOKENS.find((item) => item.token === token);
}

function resolveRadiusValue(token: string): number | undefined {
    return DEFAULT_RADIUS_TOKENS.find((item) => item.token === token)?.value;
}

function deriveFillToken(classes: string[], fallbackNode: FigmaNodeSpec): string | undefined {
    const mapped = mapTailwindToTokens(classes.join(' ')).colors[0];
    if (mapped) {
        return mapped;
    }

    const nodeFill = fallbackNode.designTokens['fill-primary'];
    if (nodeFill === '--beige-cashmere-hex') {
        return 'color.secondary';
    }
    if (nodeFill === '--beige-richest-hex') {
        return 'color.accent';
    }

    return fallbackNode.category === 'Button' ? 'color.primary' : undefined;
}

function deriveTextFillToken(classes: string[], fallbackNode: FigmaNodeSpec): string | undefined {
    if (classes.includes('text-white')) {
        return 'color.onPrimary';
    }

    const textPrimary = fallbackNode.designTokens['text-primary'];
    if (textPrimary === '--dark-plum') {
        return 'color.primary';
    }

    return undefined;
}

function deriveRadiusToken(classes: string[], fallbackNode: FigmaNodeSpec): string | undefined {
    const mapped = mapTailwindToTokens(classes.join(' ')).radius[0];
    if (mapped) {
        return mapped;
    }

    const nodeRadius = fallbackNode.designTokens.radius;
    if (nodeRadius === 'rounded-[1.25rem]') {
        return 'radius.xl';
    }

    return fallbackNode.category === 'Button' ? 'radius.full' : undefined;
}

function buildStyles(
    classes: string[],
    fallbackNode: FigmaNodeSpec,
    normalized: NormalizedOutput | null
): FigmaUiStyles {
    const fillToken = deriveFillToken(classes, fallbackNode);
    const textFillToken = deriveTextFillToken(classes, fallbackNode);
    const radiusToken = deriveRadiusToken(classes, fallbackNode);
    const typographyToken = deriveTextToken(classes);

    return {
        fill: fillToken,
        fillFallback: fillToken ? resolvePaintToken(fillToken) : undefined,
        textFill: textFillToken,
        textFillFallback: textFillToken ? resolvePaintToken(textFillToken) : undefined,
        radius: radiusToken,
        radiusFallback: radiusToken
            ? resolveRadiusValue(radiusToken)
            : fallbackNode.properties.cornerRadius,
        typography: typographyToken,
        typographyFallback: buildFallbackTextStyle(typographyToken, normalized),
        effects: fallbackNode.properties.effects,
    };
}

function convertFigmaChild(node: FigmaNodeSpec, normalized: NormalizedOutput | null): FigmaUiChild {
    const childType =
        node.type === 'TEXT' ? 'TEXT' : node.type === 'RECTANGLE' ? 'RECTANGLE' : 'FRAME';

    return {
        type: childType,
        name: node.name,
        content: childType === 'TEXT' ? humanizeName(node.name) : undefined,
        style: childType === 'TEXT' ? 'typography.button' : undefined,
        styleFallback:
            childType === 'TEXT'
                ? buildFallbackTextStyle('typography.button', normalized)
                : undefined,
        fills: node.properties.fills,
        strokes: node.properties.strokes,
        effects: node.properties.effects,
        layout: childType === 'FRAME' ? buildLayout([], node) : undefined,
        children: node.children?.map((child) => convertFigmaChild(child, normalized)),
    };
}

function buildVariantChildren(
    story: StoryVariantDefinition | null,
    fallbackNode: FigmaNodeSpec,
    normalized: NormalizedOutput | null
): FigmaUiChild[] {
    if (story) {
        return [
            {
                type: 'TEXT',
                name: `${story.name} Label`,
                content: story.content,
                style: deriveTextToken(splitClasses(story.className)),
                styleFallback: buildFallbackTextStyle(
                    deriveTextToken(splitClasses(story.className)),
                    normalized
                ),
            },
        ];
    }

    if (fallbackNode.children && fallbackNode.children.length > 0) {
        return fallbackNode.children.map((child) => convertFigmaChild(child, normalized));
    }

    if (fallbackNode.category === 'Button') {
        return [
            {
                type: 'TEXT',
                name: `${fallbackNode.name} Label`,
                content: humanizeName(fallbackNode.name),
                style: 'typography.button',
                styleFallback: buildFallbackTextStyle('typography.button', normalized),
            },
        ];
    }

    return [];
}

function mergeTokenPaints(normalized: NormalizedOutput | null): TokenPaintDefinition[] {
    const fromNormalized = (normalized?.design_tokens.colors ?? []).map((token: ColorToken) => ({
        token: token.name,
        figmaName: token.figmaName,
        aliases: [token.name, token.figmaName],
        hex: token.hex,
    }));

    const byToken = new Map<string, TokenPaintDefinition>();
    for (const token of [...DEFAULT_PAINT_TOKENS, ...fromNormalized]) {
        if (!byToken.has(token.token)) {
            byToken.set(token.token, token);
        }
    }

    return [...byToken.values()];
}

function mergeTextTokens(normalized: NormalizedOutput | null): TokenTextDefinition[] {
    const fromNormalized = (normalized?.design_tokens.typography ?? []).map((token) =>
        mapTypographyToken(token, token.name)
    );

    const byToken = new Map<string, TokenTextDefinition>();
    for (const token of [...DEFAULT_TEXT_TOKENS, ...fromNormalized]) {
        if (!byToken.has(token.token)) {
            byToken.set(token.token, token);
        }
    }

    return [...byToken.values()];
}

async function parseStoryVariantDefinitions(
    story: StorybookStory
): Promise<StoryVariantDefinition[]> {
    const storyFilePath = resolveProjectFile(story.storyFile);
    const content = await readFile(storyFilePath, 'utf8');
    const variants: StoryVariantDefinition[] = [];

    for (const storyName of story.stories) {
        const startPattern = new RegExp(`export\\s+const\\s+${storyName}\\s*=`);
        const startIndex = content.search(startPattern);
        if (startIndex === -1) {
            continue;
        }

        const remainder = content.slice(startIndex);
        const nextExportMatch = remainder.slice(1).match(/\nexport\s+const\s+\w+\s*=/);
        const endIndex =
            nextExportMatch?.index !== undefined
                ? startIndex + 1 + nextExportMatch.index
                : content.length;
        const block = content.slice(startIndex, endIndex);

        const classNameMatch = block.match(/className:\s*['"`]([^'"`]+)['"`]/);
        const childrenLiteralMatch = block.match(/children:\s*['"`]([^'"`]+)['"`]/s);
        const childrenContent = childrenLiteralMatch?.[1]?.trim() || humanizeName(storyName);

        variants.push({
            name: humanizeName(storyName),
            className: classNameMatch?.[1]?.trim() || '',
            content: childrenContent,
        });
    }

    return variants;
}

async function buildStoryIndex(
    extraction: ExtractionResult
): Promise<Map<string, StoryVariantDefinition[]>> {
    const index = new Map<string, StoryVariantDefinition[]>();

    for (const story of extraction.storybook) {
        const variants = await parseStoryVariantDefinitions(story);
        if (variants.length > 0) {
            index.set(story.componentName, variants);
        }
    }

    return index;
}

function findDetectedComponent(
    detection: DetectionResult,
    node: FigmaNodeSpec
): DetectedComponent | undefined {
    return detection.components.find((component) => component.name === node.name);
}

function buildComponentSet(
    node: FigmaNodeSpec,
    detection: DetectionResult,
    storyIndex: Map<string, StoryVariantDefinition[]>,
    normalized: NormalizedOutput | null
): FigmaUiComponentSet {
    const detected = findDetectedComponent(detection, node);
    const storyVariants = storyIndex.get(node.name) ?? [];
    const variants: FigmaUiVariant[] = [];

    if (storyVariants.length > 0) {
        for (const story of storyVariants) {
            const classes = splitClasses(story.className);
            const tokenBindings = mapTailwindToTokens(story.className);

            variants.push({
                name: story.name,
                source: 'storybook',
                sourceFilePath: detected?.filePath ?? node.sourceFilePath,
                category: node.category,
                layout: buildLayout(classes, node),
                styles: buildStyles(classes, node, normalized),
                tokenBindings,
                children: buildVariantChildren(story, node, normalized),
            });
        }
    } else {
        variants.push({
            name: 'Default',
            source: 'manifest',
            sourceFilePath: detected?.filePath ?? node.sourceFilePath,
            category: node.category,
            layout: buildLayout([], node),
            styles: buildStyles([], node, normalized),
            tokenBindings: mapTailwindToTokens(''),
            children: buildVariantChildren(null, node, normalized),
        });
    }

    return {
        type: 'COMPONENT_SET',
        name: node.name,
        category: node.category,
        sourceFilePath: detected?.filePath ?? node.sourceFilePath,
        nodeId: node.id,
        variants,
    };
}

function flattenNodes(manifest: ExportSourceManifest): FigmaNodeSpec[] {
    return manifest.pages.flatMap((page) => page.children);
}

async function resolveSourceManifest(): Promise<string> {
    if (explicitInput) {
        return resolveProjectFile(explicitInput);
    }

    if (useLatest) {
        return findLatestFile(FIGMA_DATA_ROOT, ['enhanced-', 'layout-enriched-', 'sync-manifest-']);
    }

    throw new Error('No input manifest provided. Use --input <path> or --latest.');
}

async function resolveManifestInputs(manifest: ExportSourceManifest): Promise<{
    sourceDetection: string;
    sourceTokens: string | null;
}> {
    if ('sourceDetection' in manifest) {
        return {
            sourceDetection: manifest.sourceDetection,
            sourceTokens: manifest.sourceTokens,
        };
    }

    const upstreamManifest = await readJsonFile<SyncManifest | LayoutEnrichedManifest>(
        resolveProjectFile(manifest.sourceManifest)
    );

    return {
        sourceDetection: upstreamManifest.sourceDetection,
        sourceTokens: upstreamManifest.sourceTokens,
    };
}

async function buildDocument(): Promise<FigmaUiDocument> {
    const manifestPath = await resolveSourceManifest();
    const manifest = await readJsonFile<ExportSourceManifest>(manifestPath);
    const manifestInputs = await resolveManifestInputs(manifest);
    const detection = await readJsonFile<DetectionResult>(
        resolveProjectFile(manifestInputs.sourceDetection)
    );
    const extraction = await readJsonFile<ExtractionResult>(
        resolveProjectFile(detection.sourceExtraction)
    );
    const normalized = manifestInputs.sourceTokens
        ? await readJsonFile<NormalizedOutput>(resolveProjectFile(manifestInputs.sourceTokens))
        : null;
    const storyIndex = await buildStoryIndex(extraction);

    const components = flattenNodes(manifest).map((node) =>
        buildComponentSet(node, detection, storyIndex, normalized)
    );

    return {
        version: '1.0',
        timestamp: new Date().toISOString(),
        versionLabel: manifest.versionLabel,
        sourceManifest: projectRelative(manifestPath),
        mode: 'plugin',
        tokens: {
            paintStyles: mergeTokenPaints(normalized),
            textStyles: mergeTextTokens(normalized),
            radius: DEFAULT_RADIUS_TOKENS,
        },
        components,
        stats: {
            totalComponents: components.length,
            totalVariants: components.reduce(
                (count, component) => count + component.variants.length,
                0
            ),
        },
    };
}

async function writeDocument(document: FigmaUiDocument): Promise<void> {
    const outputDirectory = outputOverride
        ? path.dirname(resolveProjectFile(outputOverride))
        : FIGMA_DATA_ROOT;
    const timestamp = document.timestamp.replace(/[:.]/g, '-');
    const versionedPath = outputOverride
        ? resolveProjectFile(outputOverride)
        : path.join(outputDirectory, `figma-ui-${timestamp}.json`);
    const latestPath = path.join(outputDirectory, 'figma-ui.json');

    if (isDryRun) {
        console.log(
            `[design_sync] DRY RUN: would write ${projectRelative(versionedPath)} and ${projectRelative(latestPath)}`
        );
        console.log(
            `[design_sync] Summary: ${document.stats.totalComponents} component sets, ${document.stats.totalVariants} variants`
        );
        return;
    }

    await mkdir(outputDirectory, { recursive: true });
    const serialized = `${JSON.stringify(document, null, 2)}\n`;
    await writeFile(versionedPath, serialized, 'utf8');
    await writeFile(latestPath, serialized, 'utf8');

    console.log(`[design_sync] Wrote ${projectRelative(versionedPath)}`);
    console.log(`[design_sync] Updated ${projectRelative(latestPath)}`);
}

async function serveDocument(document: FigmaUiDocument): Promise<void> {
    const app = express();

    app.get('/health', (_request, response) => {
        response.json({ ok: true, mode: 'design-sync-plugin' });
    });

    app.get('/figma-data', (_request, response) => {
        response.json(document);
    });

    await new Promise<void>((resolve) => {
        app.listen(port, () => {
            console.log(`[design_sync] Serving figma-ui at http://127.0.0.1:${port}/figma-data`);
            resolve();
        });
    });
}

async function main(): Promise<void> {
    const document = await buildDocument();
    await writeDocument(document);

    if (shouldServe) {
        await serveDocument(document);
    }
}

main().catch((error) => {
    console.error('[design_sync] FATAL:', error);
    process.exit(1);
});

export type {
    FigmaUiDocument,
    FigmaUiComponentSet,
    FigmaUiVariant,
    FigmaUiChild,
    FigmaUiLayout,
    FigmaUiStyles,
    TokenPaintDefinition,
    TokenTextDefinition,
    TokenRadiusDefinition,
};
