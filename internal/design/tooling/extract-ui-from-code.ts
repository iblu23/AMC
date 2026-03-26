#!/usr/bin/env tsx

/**
 * extract_ui_from_code — Extract structured UI and design tokens from the AMC codebase.
 *
 * Scans React/TSX component files to identify:
 *   - Component definitions (name, props, file path)
 *   - Tailwind CSS classes used per component
 *   - CSS custom property references (design tokens)
 *   - Page-level component composition
 *   - Storybook story metadata (when --storybook flag is set)
 *
 * Output is written to internal/design/generated-ui/extraction-{timestamp}.json
 *
 * Usage:
 *   npx tsx internal/design/tooling/extract-ui-from-code.ts [paths...] [flags]
 *   npx tsx internal/design/tooling/extract-ui-from-code.ts src/components src/app --storybook
 *   npx tsx internal/design/tooling/extract-ui-from-code.ts --dry-run
 */

import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const PROJECT_ROOT = process.cwd();
const OUTPUT_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'generated-ui');
const DEFAULT_PATHS = ['src/components', 'src/app'];
const DEFAULT_TAILWIND_CONFIG = 'tailwind.config.js';
const TSX_EXTENSIONS = new Set(['.tsx', '.jsx']);
const isDryRun = process.argv.includes('--dry-run');
const useStorybook = process.argv.includes('--storybook');

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ExtractedComponent {
    name: string;
    filePath: string;
    exportType: 'named' | 'default' | 'unknown';
    props: string[];
    tailwindClasses: string[];
    cssVariables: string[];
    hasMotion: boolean;
    hasGlassPanel: boolean;
    lineCount: number;
}

interface ExtractedPage {
    route: string;
    filePath: string;
    importedComponents: string[];
    isServerComponent: boolean;
    tailwindClasses: string[];
    cssVariables: string[];
}

interface DesignTokenRef {
    variable: string;
    occurrences: number;
    files: string[];
}

interface StorybookStory {
    componentName: string;
    storyFile: string;
    stories: string[];
}

interface ExtractionResult {
    timestamp: string;
    scannedPaths: string[];
    components: ExtractedComponent[];
    pages: ExtractedPage[];
    design_tokens: {
        cssVariables: DesignTokenRef[];
        tailwindClassFrequency: Record<string, number>;
    };
    storybook: StorybookStory[];
    stats: {
        totalFiles: number;
        totalComponents: number;
        totalPages: number;
        totalCssVariables: number;
        totalUniqueClasses: number;
    };
}

// ---------------------------------------------------------------------------
// Regex patterns
// ---------------------------------------------------------------------------

// Match Tailwind classes in className="..." or className={`...`} or className={cn(...)}
const CLASS_NAME_PATTERNS = [
    /className=["'`]([^"'`]+)["'`]/g,
    /className=\{[`'"]([^`'"]+)[`'"]\}/g,
    /className=\{(?:cn|clsx|twMerge)\(([^)]+)\)\}/g,
];

// Match CSS custom properties: var(--something) or --something references
const CSS_VAR_PATTERN = /var\(--([a-zA-Z0-9-]+)(?:,\s*[^)]+)?\)|--([a-zA-Z0-9-]+(?:-hex|-rgb)?)/g;

// Match component exports
const NAMED_EXPORT_PATTERN = /export\s+(?:const|function)\s+([A-Z][A-Za-z0-9]+)/g;
const DEFAULT_EXPORT_PATTERN = /export\s+default\s+(?:function\s+)?([A-Z][A-Za-z0-9]*)/g;

// Match props interface/type
const PROPS_PATTERN = /interface\s+\w*Props\w*\s*\{([^}]+)\}/gs;
const PROPS_FIELD_PATTERN = /^\s*(\w+)[?:]?\s*:/gm;

// Match imports
const IMPORT_PATTERN = /import\s+(?:\{[^}]+\}|\w+)\s+from\s+['"]([^'"]+)['"]/g;

// Match 'use client' directive
const USE_CLIENT_PATTERN = /^['"]use client['"]/m;

// Match framer motion usage
const MOTION_PATTERN = /motion\.|<motion\./;

// Match GlassPanel usage
const GLASS_PANEL_PATTERN = /GlassPanel|glass-panel|glasspanel/i;

// Match Storybook stories
const STORY_META_PATTERN = /const\s+meta\s*[:=]\s*\{[^}]*title:\s*['"]([^'"]+)['"]/;
const STORY_EXPORT_PATTERN = /export\s+const\s+(\w+)\s*[:=]/g;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function collectFiles(dir: string, extensions: Set<string>): Promise<string[]> {
    const results: string[] = [];
    let entries;
    try {
        entries = await readdir(dir, { withFileTypes: true });
    } catch {
        return results;
    }

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (
                entry.name === 'node_modules' ||
                entry.name === '.next' ||
                entry.name === '__tests__'
            ) {
                continue;
            }
            results.push(...(await collectFiles(fullPath, extensions)));
        } else if (extensions.has(path.extname(entry.name))) {
            results.push(fullPath);
        }
    }
    return results;
}

function extractTailwindClasses(content: string): string[] {
    const classes = new Set<string>();
    for (const pattern of CLASS_NAME_PATTERNS) {
        const regex = new RegExp(pattern.source, pattern.flags);
        let match;
        while ((match = regex.exec(content)) !== null) {
            const raw = match[1];
            if (raw) {
                for (const cls of raw.split(/\s+/)) {
                    const trimmed = cls.trim().replace(/['"`,{}]/g, '');
                    if (trimmed && !trimmed.startsWith('$') && !trimmed.startsWith('{')) {
                        classes.add(trimmed);
                    }
                }
            }
        }
    }
    return [...classes].sort();
}

function extractCssVariables(content: string): string[] {
    const vars = new Set<string>();
    let match;
    const regex = new RegExp(CSS_VAR_PATTERN.source, CSS_VAR_PATTERN.flags);
    while ((match = regex.exec(content)) !== null) {
        const varName = match[1] || match[2];
        if (varName) {
            vars.add(`--${varName}`);
        }
    }
    return [...vars].sort();
}

function extractProps(content: string): string[] {
    const props: string[] = [];
    let propsMatch;
    const propsRegex = new RegExp(PROPS_PATTERN.source, PROPS_PATTERN.flags);
    while ((propsMatch = propsRegex.exec(content)) !== null) {
        const body = propsMatch[1];
        let fieldMatch;
        const fieldRegex = new RegExp(PROPS_FIELD_PATTERN.source, PROPS_FIELD_PATTERN.flags);
        while ((fieldMatch = fieldRegex.exec(body)) !== null) {
            if (fieldMatch[1]) {
                props.push(fieldMatch[1]);
            }
        }
    }
    return props;
}

function extractComponentName(
    content: string,
    filePath: string
): { name: string; exportType: ExtractedComponent['exportType'] } {
    let match;

    const namedRegex = new RegExp(NAMED_EXPORT_PATTERN.source, NAMED_EXPORT_PATTERN.flags);
    match = namedRegex.exec(content);
    if (match?.[1]) {
        return { name: match[1], exportType: 'named' };
    }

    const defaultRegex = new RegExp(DEFAULT_EXPORT_PATTERN.source, DEFAULT_EXPORT_PATTERN.flags);
    match = defaultRegex.exec(content);
    if (match?.[1]) {
        return { name: match[1], exportType: 'default' };
    }

    // Fallback: derive from file name
    const baseName = path.basename(filePath, path.extname(filePath));
    if (baseName === 'index' || baseName === 'page' || baseName === 'layout') {
        const parentDir = path.basename(path.dirname(filePath));
        return { name: parentDir, exportType: 'unknown' };
    }
    return { name: baseName, exportType: 'unknown' };
}

function extractImportedComponents(content: string): string[] {
    const components: string[] = [];
    let match;
    const regex = new RegExp(IMPORT_PATTERN.source, IMPORT_PATTERN.flags);
    while ((match = regex.exec(content)) !== null) {
        const importPath = match[1];
        if (
            importPath &&
            !importPath.startsWith('react') &&
            !importPath.startsWith('next') &&
            !importPath.includes('node_modules')
        ) {
            const importBlock = match[0];
            const namedImports = importBlock.match(/\{([^}]+)\}/);
            if (namedImports?.[1]) {
                for (const name of namedImports[1].split(',')) {
                    const trimmed = name
                        .trim()
                        .split(/\s+as\s+/)[0]
                        .trim();
                    if (trimmed && /^[A-Z]/.test(trimmed)) {
                        components.push(trimmed);
                    }
                }
            }
        }
    }
    return components;
}

// ---------------------------------------------------------------------------
// Extractors
// ---------------------------------------------------------------------------

async function extractComponent(filePath: string, content: string): Promise<ExtractedComponent> {
    const { name, exportType } = extractComponentName(content, filePath);
    const tailwindClasses = extractTailwindClasses(content);
    const cssVariables = extractCssVariables(content);
    const props = extractProps(content);
    const lineCount = content.split('\n').length;

    return {
        name,
        filePath: path.relative(PROJECT_ROOT, filePath),
        exportType,
        props,
        tailwindClasses,
        cssVariables,
        hasMotion: MOTION_PATTERN.test(content),
        hasGlassPanel: GLASS_PANEL_PATTERN.test(content),
        lineCount,
    };
}

async function extractPage(filePath: string, content: string): Promise<ExtractedPage> {
    const relativePath = path.relative(PROJECT_ROOT, filePath);
    const isServerComponent = !USE_CLIENT_PATTERN.test(content);
    const tailwindClasses = extractTailwindClasses(content);
    const cssVariables = extractCssVariables(content);
    const importedComponents = extractImportedComponents(content);

    // Derive route from file path (src/app/[locale]/procedures/page.tsx → /[locale]/procedures)
    let route = relativePath
        .replace(/^src\/app/, '')
        .replace(/\/page\.tsx$/, '')
        .replace(/\/layout\.tsx$/, ' (layout)');
    if (!route || route === ' (layout)') {
        route = '/' + route.trim();
    }

    return {
        route: route.trim(),
        filePath: relativePath,
        importedComponents,
        isServerComponent,
        tailwindClasses,
        cssVariables,
    };
}

async function extractStorybookStories(dir: string): Promise<StorybookStory[]> {
    const storyFiles = await collectFiles(dir, new Set(['.tsx', '.ts', '.jsx', '.js']));
    const stories: StorybookStory[] = [];

    for (const filePath of storyFiles) {
        if (!filePath.includes('.stories.')) continue;
        const content = await readFile(filePath, 'utf-8');
        const metaMatch = STORY_META_PATTERN.exec(content);
        const componentName =
            metaMatch?.[1] ?? path.basename(filePath).replace(/\.stories\.\w+$/, '');

        const storyNames: string[] = [];
        let storyMatch;
        const regex = new RegExp(STORY_EXPORT_PATTERN.source, STORY_EXPORT_PATTERN.flags);
        while ((storyMatch = regex.exec(content)) !== null) {
            const name = storyMatch[1];
            if (name && name !== 'meta' && name !== 'default') {
                storyNames.push(name);
            }
        }

        if (storyNames.length > 0) {
            stories.push({
                componentName,
                storyFile: path.relative(PROJECT_ROOT, filePath),
                stories: storyNames,
            });
        }
    }

    return stories;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<ExtractionResult> {
    // Parse paths from CLI args (skip flags)
    const cliPaths = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
    const scanPaths = cliPaths.length > 0 ? cliPaths : DEFAULT_PATHS;
    const absolutePaths = scanPaths.map((p) => path.resolve(PROJECT_ROOT, p));

    console.log(`[extract_ui] Scanning: ${scanPaths.join(', ')}`);
    console.log(`[extract_ui] Storybook: ${useStorybook ? 'enabled' : 'disabled'}`);
    console.log(`[extract_ui] Tailwind config: ${DEFAULT_TAILWIND_CONFIG}`);

    // Collect all TSX/JSX files
    const allFiles: string[] = [];
    for (const scanPath of absolutePaths) {
        const files = await collectFiles(scanPath, TSX_EXTENSIONS);
        allFiles.push(...files);
    }

    console.log(`[extract_ui] Found ${allFiles.length} component files`);

    const components: ExtractedComponent[] = [];
    const pages: ExtractedPage[] = [];
    const cssVarMap = new Map<string, { count: number; files: Set<string> }>();
    const classFreq: Record<string, number> = {};

    for (const filePath of allFiles) {
        const content = await readFile(filePath, 'utf-8');
        const relativePath = path.relative(PROJECT_ROOT, filePath);
        const isPage = /(?:page|layout)\.tsx$/.test(filePath);

        if (isPage) {
            pages.push(await extractPage(filePath, content));
        } else {
            components.push(await extractComponent(filePath, content));
        }

        // Aggregate CSS variables
        const vars = extractCssVariables(content);
        for (const v of vars) {
            const entry = cssVarMap.get(v) ?? { count: 0, files: new Set<string>() };
            entry.count++;
            entry.files.add(relativePath);
            cssVarMap.set(v, entry);
        }

        // Aggregate Tailwind classes
        const classes = extractTailwindClasses(content);
        for (const cls of classes) {
            classFreq[cls] = (classFreq[cls] ?? 0) + 1;
        }
    }

    // Storybook extraction
    const storybookStories: StorybookStory[] = [];
    if (useStorybook) {
        console.log('[extract_ui] Scanning for Storybook stories...');
        for (const scanPath of absolutePaths) {
            storybookStories.push(...(await extractStorybookStories(scanPath)));
        }
        console.log(`[extract_ui] Found ${storybookStories.length} Storybook stories`);
    }

    // Build token refs
    const cssVariableRefs: DesignTokenRef[] = [...cssVarMap.entries()]
        .map(([variable, data]) => ({
            variable,
            occurrences: data.count,
            files: [...data.files].sort(),
        }))
        .sort((a, b) => b.occurrences - a.occurrences);

    const result: ExtractionResult = {
        timestamp: new Date().toISOString(),
        scannedPaths: scanPaths,
        components: components.sort((a, b) => a.name.localeCompare(b.name)),
        pages: pages.sort((a, b) => a.route.localeCompare(b.route)),
        design_tokens: {
            cssVariables: cssVariableRefs,
            tailwindClassFrequency: Object.fromEntries(
                Object.entries(classFreq).sort(([, a], [, b]) => b - a)
            ),
        },
        storybook: storybookStories,
        stats: {
            totalFiles: allFiles.length,
            totalComponents: components.length,
            totalPages: pages.length,
            totalCssVariables: cssVariableRefs.length,
            totalUniqueClasses: Object.keys(classFreq).length,
        },
    };

    // Write output
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outputFile = path.join(OUTPUT_ROOT, `extraction-${timestamp}.json`);

    if (isDryRun) {
        console.log(
            `[extract_ui] DRY RUN — would write to ${path.relative(PROJECT_ROOT, outputFile)}`
        );
        console.log(`[extract_ui] Stats: ${JSON.stringify(result.stats, null, 2)}`);
    } else {
        await mkdir(OUTPUT_ROOT, { recursive: true });
        await writeFile(outputFile, JSON.stringify(result, null, 2), 'utf-8');
        console.log(`[extract_ui] Output: ${path.relative(PROJECT_ROOT, outputFile)}`);
    }

    console.log(`[extract_ui] Components: ${result.stats.totalComponents}`);
    console.log(`[extract_ui] Pages: ${result.stats.totalPages}`);
    console.log(`[extract_ui] CSS Variables: ${result.stats.totalCssVariables}`);
    console.log(`[extract_ui] Unique Tailwind Classes: ${result.stats.totalUniqueClasses}`);

    return result;
}

main().catch((err) => {
    console.error('[extract_ui] FATAL:', err);
    process.exit(1);
});

export type { ExtractionResult, ExtractedComponent, ExtractedPage, DesignTokenRef, StorybookStory };
