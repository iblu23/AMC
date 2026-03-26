#!/usr/bin/env tsx

/**
 * detect_components — Identify reusable UI components and classify them for Figma sync.
 *
 * Reads an extraction JSON (from extract-ui-from-code) and:
 *   - Groups components by type (GlassPanel, Header, Card, Section, Form, etc.)
 *   - Identifies variant relationships (same base, different props)
 *   - Detects composition patterns (which components import which)
 *   - Maps components to Stitch screen/component primitives
 *   - Assigns Figma sync priority based on reuse frequency and design system relevance
 *
 * Output is written to internal/design/components/detected-{timestamp}.json
 *
 * Usage:
 *   npx tsx internal/design/tooling/detect-components.ts <extraction-file>
 *   npx tsx internal/design/tooling/detect-components.ts --latest
 *   npx tsx internal/design/tooling/detect-components.ts --dry-run
 */

import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
    ExtractionResult,
    ExtractedComponent,
    ExtractedPage,
} from './extract-ui-from-code.js';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const PROJECT_ROOT = process.cwd();
const EXTRACTION_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'generated-ui');
const COMPONENTS_OUTPUT_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'components');
const isDryRun = process.argv.includes('--dry-run');
const useLatest = process.argv.includes('--latest');

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ComponentCategory =
    | 'GlassPanel'
    | 'Header'
    | 'Card'
    | 'Section'
    | 'Form'
    | 'Navigation'
    | 'Modal'
    | 'Button'
    | 'List'
    | 'Media'
    | 'Layout'
    | 'Provider'
    | 'Utility'
    | 'Page'
    | 'Unknown';

type StitchPrimitive = 'screen' | 'component' | 'variant' | 'section';

type SyncPriority = 'critical' | 'high' | 'medium' | 'low' | 'skip';

interface DetectedComponent {
    name: string;
    filePath: string;
    category: ComponentCategory;
    stitchPrimitive: StitchPrimitive;
    syncPriority: SyncPriority;
    props: string[];
    designSystemRelevance: number; // 0-100 score
    isReusable: boolean;
    usedBy: string[];
    uses: string[];
    tailwindClassCount: number;
    cssVariableCount: number;
    hasMotion: boolean;
    hasGlassPanel: boolean;
    variants: string[];
    screenDescription: string; // Prompt for mcp_stitch_generate_screen_from_text
}

interface ComponentGroup {
    category: ComponentCategory;
    components: DetectedComponent[];
    totalCount: number;
}

interface DetectionResult {
    timestamp: string;
    sourceExtraction: string;
    components: DetectedComponent[];
    groups: ComponentGroup[];
    compositionGraph: Array<{ from: string; to: string }>;
    stats: {
        totalDetected: number;
        byCategory: Record<ComponentCategory, number>;
        byPriority: Record<SyncPriority, number>;
        reusableCount: number;
        glassPanelCount: number;
        motionCount: number;
    };
}

// ---------------------------------------------------------------------------
// Classification rules
// ---------------------------------------------------------------------------

const CATEGORY_PATTERNS: Array<{ pattern: RegExp; category: ComponentCategory }> = [
    { pattern: /GlassPanel/i, category: 'GlassPanel' },
    { pattern: /Header|Nav(?:bar|igation)?|TopBar|AppBar/i, category: 'Header' },
    { pattern: /Card|Tile|Item(?!s)/i, category: 'Card' },
    { pattern: /Section|Hero|Banner|Footer|CTA/i, category: 'Section' },
    { pattern: /Form|Input|Select|Checkbox|Radio|TextArea|DatePicker/i, category: 'Form' },
    { pattern: /Nav|Menu|Sidebar|Breadcrumb|Tab|Pagination/i, category: 'Navigation' },
    { pattern: /Modal|Dialog|Drawer|Sheet|Popover|Tooltip|Toast/i, category: 'Modal' },
    { pattern: /Button|Btn|Link|CTA/i, category: 'Button' },
    { pattern: /List|Table|Grid|Carousel|Slider|Gallery/i, category: 'List' },
    { pattern: /Image|Video|Avatar|Icon|Logo|Media|Responsive/i, category: 'Media' },
    { pattern: /Layout|Container|Wrapper|Provider|Context/i, category: 'Layout' },
    { pattern: /Provider|Context|Store/i, category: 'Provider' },
    { pattern: /utils?|helper|hook|use[A-Z]/i, category: 'Utility' },
];

function classifyComponent(component: ExtractedComponent): ComponentCategory {
    // Check GlassPanel usage first (highest priority)
    if (component.hasGlassPanel) {
        return 'GlassPanel';
    }

    // Check name patterns
    for (const { pattern, category } of CATEGORY_PATTERNS) {
        if (pattern.test(component.name)) {
            return category;
        }
    }

    // Check file path patterns
    if (component.filePath.includes('/shared/')) return 'Card';
    if (component.filePath.includes('/forms/') || component.filePath.includes('/form/'))
        return 'Form';
    if (component.filePath.includes('/layout')) return 'Layout';

    return 'Unknown';
}

function mapToStitchPrimitive(category: ComponentCategory, isPage: boolean): StitchPrimitive {
    if (isPage) return 'screen';

    switch (category) {
        case 'GlassPanel':
        case 'Card':
        case 'Button':
        case 'Form':
        case 'Media':
            return 'component';
        case 'Header':
        case 'Section':
        case 'Navigation':
        case 'List':
            return 'section';
        case 'Layout':
        case 'Provider':
        case 'Utility':
        case 'Modal':
            return 'component';
        default:
            return 'component';
    }
}

function calculateDesignSystemRelevance(component: ExtractedComponent): number {
    let score = 0;

    // Glass panel usage is highly relevant
    if (component.hasGlassPanel) score += 30;

    // Motion/animation presence
    if (component.hasMotion) score += 15;

    // CSS variable usage (design tokens)
    score += Math.min(component.cssVariables.length * 5, 25);

    // Tailwind class density
    score += Math.min(component.tailwindClasses.length, 20);

    // Props interface suggests reusability
    score += Math.min(component.props.length * 2, 10);

    return Math.min(score, 100);
}

function assignSyncPriority(
    component: ExtractedComponent,
    category: ComponentCategory,
    relevance: number
): SyncPriority {
    // Skip providers and utilities
    if (category === 'Provider' || category === 'Utility') return 'skip';

    // Critical: GlassPanel components
    if (category === 'GlassPanel') return 'critical';

    // High: high relevance score or is a Section/Header
    if (relevance >= 60) return 'high';
    if (category === 'Header' || category === 'Section') return 'high';

    // Medium: moderate relevance
    if (relevance >= 30) return 'medium';

    // Low: everything else
    return 'low';
}

function generateScreenDescription(
    component: ExtractedComponent,
    category: ComponentCategory
): string {
    const colorContext =
        'Colors: dark plum (#2d202c) text, gold (#cea277) accent, cashmere (#f0e8ef) and iris (#ede8f5) backgrounds.';

    switch (category) {
        case 'GlassPanel':
            return `A luxury glassmorphism ${component.name} component with multi-layer glass effect: ambient glow, gradient border, backdrop blur, inner gradient, and radial highlights. ${component.hasMotion ? 'Includes hover/scroll animations. ' : ''}${colorContext} Rounded corners (16px). Generous padding.`;

        case 'Header':
            return `A transparent navigation header "${component.name}" for a luxury medical website. Fully transparent background, no blur. Uppercase navigation links with wide letter spacing. Pill-shaped CTA with subtle gold border. ${colorContext}`;

        case 'Card':
            return `A premium content card "${component.name}" with${component.hasGlassPanel ? ' glassmorphism layers,' : ''} subtle border, rounded corners (16px), and ${component.hasMotion ? 'hover lift animation' : 'static layout'}. ${colorContext}`;

        case 'Section':
            return `A full-width section "${component.name}" with gradient background, generous vertical padding. ${component.hasMotion ? 'Scroll-triggered entrance animations. ' : ''}${colorContext}`;

        case 'Form':
            return `A premium form component "${component.name}" with elegant input styling, rounded corners, subtle borders, and clear labeling. ${colorContext}`;

        case 'Navigation':
            return `A navigation component "${component.name}" with transparent styling, uppercase text, wide letter spacing. ${colorContext}`;

        case 'Modal':
            return `An overlay dialog "${component.name}" with glassmorphism backdrop, centered card, and smooth enter/exit animations. ${colorContext}`;

        case 'Button':
            return `A premium button "${component.name}" with pill shape (rounded-full), transparent background with subtle gold border, uppercase text. Hover state with gentle lift. ${colorContext}`;

        case 'List':
            return `A premium list/gallery "${component.name}" with responsive grid layout, ${component.hasGlassPanel ? 'glassmorphism cards, ' : ''}${component.hasMotion ? 'staggered entrance animations' : 'clean layout'}. ${colorContext}`;

        case 'Media':
            return `A media component "${component.name}" with responsive sizing, rounded corners, and optimized loading. ${colorContext}`;

        default:
            return `A UI component "${component.name}" following the AMC luxury medical design system. ${colorContext}`;
    }
}

// ---------------------------------------------------------------------------
// Composition graph
// ---------------------------------------------------------------------------

function buildCompositionGraph(
    components: ExtractedComponent[],
    pages: ExtractedPage[]
): Array<{ from: string; to: string }> {
    const edges: Array<{ from: string; to: string }> = [];
    const componentNames = new Set(components.map((c) => c.name));

    // Pages → Components they import
    for (const page of pages) {
        for (const imported of page.importedComponents) {
            if (componentNames.has(imported)) {
                edges.push({ from: page.route || page.filePath, to: imported });
            }
        }
    }

    return edges;
}

function findVariants(components: ExtractedComponent[]): Map<string, string[]> {
    const variantMap = new Map<string, string[]>();

    // Group by base name (e.g., Button, ButtonPrimary, ButtonOutline → base "Button")
    for (const comp of components) {
        // Find potential base name
        const baseMatch = comp.name.match(/^([A-Z][a-z]+(?:[A-Z][a-z]+)?)/);
        if (baseMatch?.[1]) {
            const base = baseMatch[1];
            const existing = variantMap.get(base) ?? [];
            existing.push(comp.name);
            variantMap.set(base, existing);
        }
    }

    // Only keep groups with actual variants (>1 component)
    for (const [key, values] of variantMap) {
        if (values.length <= 1) {
            variantMap.delete(key);
        }
    }

    return variantMap;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function findLatestExtraction(): Promise<string> {
    const files = await readdir(EXTRACTION_ROOT);
    const extractions = files
        .filter((f) => f.startsWith('extraction-') && f.endsWith('.json'))
        .sort()
        .reverse();

    if (extractions.length === 0) {
        throw new Error('No extraction files found. Run extract-ui-from-code first.');
    }
    return path.join(EXTRACTION_ROOT, extractions[0]);
}

async function main(): Promise<DetectionResult> {
    // Find input file
    let inputFile: string;
    if (useLatest) {
        inputFile = await findLatestExtraction();
    } else {
        const cliArgs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
        if (cliArgs.length === 0) {
            inputFile = await findLatestExtraction();
        } else {
            inputFile = path.resolve(PROJECT_ROOT, cliArgs[0]);
        }
    }

    console.log(`[detect_components] Input: ${path.relative(PROJECT_ROOT, inputFile)}`);

    const rawContent = await readFile(inputFile, 'utf-8');
    const extraction: ExtractionResult = JSON.parse(rawContent);

    // Build variant map
    const variantMap = findVariants(extraction.components);

    // Build composition graph
    const compositionGraph = buildCompositionGraph(extraction.components, extraction.pages);

    // Build usage map (who uses whom)
    const usedByMap = new Map<string, Set<string>>();
    for (const edge of compositionGraph) {
        const existing = usedByMap.get(edge.to) ?? new Set<string>();
        existing.add(edge.from);
        usedByMap.set(edge.to, existing);
    }

    // Detect and classify each component
    const detectedComponents: DetectedComponent[] = [];

    for (const comp of extraction.components) {
        const category = classifyComponent(comp);
        const relevance = calculateDesignSystemRelevance(comp);
        const priority = assignSyncPriority(comp, category, relevance);
        const stitchPrimitive = mapToStitchPrimitive(category, false);
        const usedBy = [...(usedByMap.get(comp.name) ?? [])];

        // Find what this component uses
        const usesEdges = compositionGraph.filter((e) => e.from === comp.name);
        const uses = usesEdges.map((e) => e.to);

        // Find variants
        let variants: string[] = [];
        for (const [_base, variantNames] of variantMap) {
            if (variantNames.includes(comp.name)) {
                variants = variantNames.filter((v) => v !== comp.name);
                break;
            }
        }

        detectedComponents.push({
            name: comp.name,
            filePath: comp.filePath,
            category,
            stitchPrimitive,
            syncPriority: priority,
            props: comp.props,
            designSystemRelevance: relevance,
            isReusable: usedBy.length > 1 || comp.props.length > 0,
            usedBy,
            uses,
            tailwindClassCount: comp.tailwindClasses.length,
            cssVariableCount: comp.cssVariables.length,
            hasMotion: comp.hasMotion,
            hasGlassPanel: comp.hasGlassPanel,
            variants,
            screenDescription: generateScreenDescription(comp, category),
        });
    }

    // Also detect pages as screens
    for (const page of extraction.pages) {
        const fakeComp: ExtractedComponent = {
            name: page.route || path.basename(page.filePath),
            filePath: page.filePath,
            exportType: 'default',
            props: [],
            tailwindClasses: page.tailwindClasses,
            cssVariables: page.cssVariables,
            hasMotion: false,
            hasGlassPanel: false,
            lineCount: 0,
        };
        const relevance = calculateDesignSystemRelevance(fakeComp);

        detectedComponents.push({
            name: page.route || path.basename(page.filePath),
            filePath: page.filePath,
            category: 'Page',
            stitchPrimitive: 'screen',
            syncPriority: 'high',
            props: [],
            designSystemRelevance: relevance,
            isReusable: false,
            usedBy: [],
            uses: page.importedComponents,
            tailwindClassCount: page.tailwindClasses.length,
            cssVariableCount: page.cssVariables.length,
            hasMotion: false,
            hasGlassPanel: false,
            variants: [],
            screenDescription: `A full page screen for route "${page.route}". ${page.isServerComponent ? 'Server-rendered. ' : 'Client-side interactivity. '}Imports: ${page.importedComponents.join(', ') || 'none'}. Colors: dark plum (#2d202c), gold (#cea277), cashmere (#f0e8ef), iris (#ede8f5).`,
        });
    }

    // Sort by priority then relevance
    const priorityOrder: Record<SyncPriority, number> = {
        critical: 0,
        high: 1,
        medium: 2,
        low: 3,
        skip: 4,
    };
    detectedComponents.sort((a, b) => {
        const pDiff = priorityOrder[a.syncPriority] - priorityOrder[b.syncPriority];
        if (pDiff !== 0) return pDiff;
        return b.designSystemRelevance - a.designSystemRelevance;
    });

    // Build groups
    const groupMap = new Map<ComponentCategory, DetectedComponent[]>();
    for (const comp of detectedComponents) {
        const existing = groupMap.get(comp.category) ?? [];
        existing.push(comp);
        groupMap.set(comp.category, existing);
    }

    const groups: ComponentGroup[] = [...groupMap.entries()]
        .map(([category, components]) => ({
            category,
            components,
            totalCount: components.length,
        }))
        .sort((a, b) => b.totalCount - a.totalCount);

    // Build stats
    const byCategory: Record<string, number> = {};
    const byPriority: Record<string, number> = {};
    for (const comp of detectedComponents) {
        byCategory[comp.category] = (byCategory[comp.category] ?? 0) + 1;
        byPriority[comp.syncPriority] = (byPriority[comp.syncPriority] ?? 0) + 1;
    }

    const result: DetectionResult = {
        timestamp: new Date().toISOString(),
        sourceExtraction: path.relative(PROJECT_ROOT, inputFile),
        components: detectedComponents,
        groups,
        compositionGraph,
        stats: {
            totalDetected: detectedComponents.length,
            byCategory: byCategory as Record<ComponentCategory, number>,
            byPriority: byPriority as Record<SyncPriority, number>,
            reusableCount: detectedComponents.filter((c) => c.isReusable).length,
            glassPanelCount: detectedComponents.filter((c) => c.hasGlassPanel).length,
            motionCount: detectedComponents.filter((c) => c.hasMotion).length,
        },
    };

    // Write output
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outputFile = path.join(COMPONENTS_OUTPUT_ROOT, `detected-${timestamp}.json`);

    if (isDryRun) {
        console.log(
            `[detect_components] DRY RUN — would write to ${path.relative(PROJECT_ROOT, outputFile)}`
        );
    } else {
        await mkdir(COMPONENTS_OUTPUT_ROOT, { recursive: true });
        await writeFile(outputFile, JSON.stringify(result, null, 2), 'utf-8');
        console.log(`[detect_components] Output: ${path.relative(PROJECT_ROOT, outputFile)}`);
    }

    console.log(`[detect_components] Total: ${result.stats.totalDetected}`);
    console.log(`[detect_components] By category: ${JSON.stringify(byCategory)}`);
    console.log(`[detect_components] By priority: ${JSON.stringify(byPriority)}`);
    console.log(`[detect_components] Reusable: ${result.stats.reusableCount}`);
    console.log(`[detect_components] GlassPanel: ${result.stats.glassPanelCount}`);
    console.log(`[detect_components] Motion: ${result.stats.motionCount}`);

    return result;
}

main().catch((err) => {
    console.error('[detect_components] FATAL:', err);
    process.exit(1);
});

export type {
    DetectedComponent,
    ComponentGroup,
    DetectionResult,
    ComponentCategory,
    SyncPriority,
    StitchPrimitive,
};
