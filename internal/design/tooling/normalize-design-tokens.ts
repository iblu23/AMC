#!/usr/bin/env tsx

/**
 * normalize_design_tokens — Convert raw Tailwind classes into structured AMC design tokens.
 *
 * Reads an extraction JSON (from extract-ui-from-code) and maps:
 *   - Tailwind color classes → AMC color tokens (hex + purpose)
 *   - Tailwind typography classes → font family/size/weight/spacing
 *   - Tailwind spacing classes → spacing scale values
 *   - Tailwind border-radius classes → shape tokens
 *   - CSS custom properties → resolved hex/HSL values
 *   - Tailwind blur/backdrop classes → glass effect tokens
 *
 * Output is written to internal/design/tokens/normalized-{timestamp}.json
 *
 * Usage:
 *   npx tsx internal/design/tooling/normalize-design-tokens.ts <extraction-file>
 *   npx tsx internal/design/tooling/normalize-design-tokens.ts --dry-run <extraction-file>
 *   npx tsx internal/design/tooling/normalize-design-tokens.ts --latest
 */

import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { mapTailwindToTokens, type TokenMappingResult } from '../tokenMapper.js';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const PROJECT_ROOT = process.cwd();
const EXTRACTION_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'generated-ui');
const TOKENS_OUTPUT_ROOT = path.join(PROJECT_ROOT, 'internal', 'design', 'tokens');
const isDryRun = process.argv.includes('--dry-run');
const useLatest = process.argv.includes('--latest');

// ---------------------------------------------------------------------------
// AMC Design System Token Map (Source of truth)
// ---------------------------------------------------------------------------

const AMC_COLOR_TOKENS: Record<string, { hex: string; purpose: string; figmaName: string }> = {
    // ── Beige Scale (hex) ─────────────────────────────────────────
    '--beige-richest': {
        hex: '#cea378',
        purpose: 'Gold accent, highlights',
        figmaName: 'Primary/Gold',
    },
    '--beige-richest-hex': {
        hex: '#cea378',
        purpose: 'Gold accent (hex ref)',
        figmaName: 'Primary/Gold',
    },
    '--beige-rich-hex': { hex: '#d3b392', purpose: 'Warm accent', figmaName: 'Primary/Gold/Rich' },
    '--beige-medium-hex': {
        hex: '#dbc7b3',
        purpose: 'Medium beige borders',
        figmaName: 'Border/Beige',
    },
    '--beige-light-hex': {
        hex: '#e5dbd1',
        purpose: 'Subtle light background',
        figmaName: 'Background/BeigeLight',
    },
    '--beige-lightest-hex': {
        hex: '#f1ede9',
        purpose: 'Card surfaces',
        figmaName: 'Surface/BeigeLightest',
    },
    '--beige-pearl-hex': {
        hex: '#f8f7f6',
        purpose: 'Primary background',
        figmaName: 'Background/Pearl',
    },
    '--beige-dark-hex': { hex: '#78573a', purpose: 'Dark beige text', figmaName: 'Text/BeigeDark' },
    '--beige-ebony-hex': { hex: '#4a3526', purpose: 'Headline text', figmaName: 'Text/Ebony' },
    '--beige-deep-hex': { hex: '#a97a4c', purpose: 'Strong gold accent', figmaName: 'Accent/Deep' },

    // ── Beige Scale (HSL refs — same hex values) ──────────────────
    '--beige-cashmere': {
        hex: '#e4dde2',
        purpose: 'Light backgrounds',
        figmaName: 'Background/Light',
    },
    '--beige-cashmere-hex': {
        hex: '#e4dde2',
        purpose: 'Light backgrounds (hex ref)',
        figmaName: 'Background/Light',
    },
    '--beige-iris': {
        hex: '#eae4ec',
        purpose: 'Secondary backgrounds',
        figmaName: 'Background/Iris',
    },
    '--beige-iris-hex': {
        hex: '#eae4ec',
        purpose: 'Secondary backgrounds (hex ref)',
        figmaName: 'Background/Iris',
    },
    '--beige-ebony': { hex: '#4a3526', purpose: 'Headline text', figmaName: 'Text/Ebony' },
    '--beige-lightest': {
        hex: '#f1ede9',
        purpose: 'Card surfaces',
        figmaName: 'Surface/BeigeLightest',
    },
    '--beige-pearl': {
        hex: '#f8f7f6',
        purpose: 'Primary background',
        figmaName: 'Background/Pearl',
    },

    // ── Beige Scale (RGB refs — same hex values) ──────────────────
    '--beige-richest-rgb': {
        hex: '#cea378',
        purpose: 'Gold accent (rgb ref)',
        figmaName: 'Primary/Gold',
    },
    '--beige-cashmere-rgb': {
        hex: '#e4dde2',
        purpose: 'Light backgrounds (rgb ref)',
        figmaName: 'Background/Light',
    },
    '--beige-iris-rgb': {
        hex: '#eae4ec',
        purpose: 'Secondary backgrounds (rgb ref)',
        figmaName: 'Background/Iris',
    },
    '--beige-plum-rgb': {
        hex: '#cfafca',
        purpose: 'Purple bridge accent (rgb ref)',
        figmaName: 'Accent/Plum',
    },
    '--beige-orchid-rgb': {
        hex: '#dac8da',
        purpose: 'Elegant orchid (rgb ref)',
        figmaName: 'Accent/Orchid',
    },
    '--beige-light-rgb': {
        hex: '#e5dbd1',
        purpose: 'Subtle light bg (rgb ref)',
        figmaName: 'Background/BeigeLight',
    },
    '--beige-lightest-rgb': {
        hex: '#f1ede9',
        purpose: 'Card surfaces (rgb ref)',
        figmaName: 'Surface/BeigeLightest',
    },
    '--beige-pearl-rgb': {
        hex: '#f8f7f6',
        purpose: 'Primary bg (rgb ref)',
        figmaName: 'Background/Pearl',
    },

    // ── Semantic Colors ───────────────────────────────────────────
    '--dark-plum': {
        hex: '#2e192b',
        purpose: 'Base text, dark backgrounds',
        figmaName: 'Text/Primary',
    },
    '--primary': { hex: '#2e192b', purpose: 'Primary brand color', figmaName: 'Primary/Default' },
    '--primary-rgb': { hex: '#2e192b', purpose: 'Primary (rgb ref)', figmaName: 'Primary/Default' },
    '--primary-hex': { hex: '#2e192b', purpose: 'Primary (hex ref)', figmaName: 'Primary/Default' },
    '--primary-foreground': {
        hex: '#ffffff',
        purpose: 'Text on primary',
        figmaName: 'Text/OnPrimary',
    },
    '--secondary': {
        hex: '#e5e0dc',
        purpose: 'Secondary background',
        figmaName: 'Background/Secondary',
    },
    '--accent': { hex: '#a58da5', purpose: 'Accent color', figmaName: 'Accent/Default' },
    '--accent-rgb': { hex: '#a58da5', purpose: 'Accent (rgb ref)', figmaName: 'Accent/Default' },
    '--accent-hex': { hex: '#a58da5', purpose: 'Accent (hex ref)', figmaName: 'Accent/Default' },
    '--muted': { hex: '#ddd9d5', purpose: 'Muted background', figmaName: 'Background/Muted' },
    '--muted-rgb': { hex: '#ddd9d5', purpose: 'Muted bg (rgb ref)', figmaName: 'Background/Muted' },
    '--muted-foreground': { hex: '#000000', purpose: 'Subdued text', figmaName: 'Text/Muted' },
    '--muted-foreground-rgb': {
        hex: '#000000',
        purpose: 'Subdued text (rgb ref)',
        figmaName: 'Text/Muted',
    },
    '--background': { hex: '#fbfaf9', purpose: 'Page background', figmaName: 'Background/Page' },
    '--background-rgb': {
        hex: '#fbfaf9',
        purpose: 'Page background (rgb ref)',
        figmaName: 'Background/Page',
    },
    '--foreground': { hex: '#000000', purpose: 'Default text', figmaName: 'Text/Default' },
    '--foreground-rgb': {
        hex: '#000000',
        purpose: 'Default text (rgb ref)',
        figmaName: 'Text/Default',
    },
    '--border': { hex: '#cbbfb4', purpose: 'Border color', figmaName: 'Border/Default' },
    '--border-rgb': { hex: '#cbbfb4', purpose: 'Border (rgb ref)', figmaName: 'Border/Default' },
    '--card': { hex: '#ffffff', purpose: 'Card background', figmaName: 'Surface/Card' },
    '--card-rgb': {
        hex: '#ffffff',
        purpose: 'Card background (rgb ref)',
        figmaName: 'Surface/Card',
    },
    '--warm': { hex: '#b5a18c', purpose: 'Warm accent', figmaName: 'Accent/Warm' },
    '--warm-rgb': { hex: '#b5a18c', purpose: 'Warm accent (rgb ref)', figmaName: 'Accent/Warm' },
    '--warm-hex': { hex: '#b5a18c', purpose: 'Warm accent (hex ref)', figmaName: 'Accent/Warm' },
    '--error': { hex: '#ef4343', purpose: 'Error / danger', figmaName: 'Semantic/Error' },

    // ── Effect Colors ─────────────────────────────────────────────
    '--glow-color-1-hex': {
        hex: '#8b5cf6',
        purpose: 'Purple glow',
        figmaName: 'Effect/Glow/Purple',
    },
    '--glow-color-2-hex': { hex: '#cea378', purpose: 'Gold glow', figmaName: 'Effect/Glow/Gold' },
    '--glow-opacity': {
        hex: 'N/A',
        purpose: 'Glow layer opacity',
        figmaName: 'Effect/Glow/Opacity',
    },
    '--line-color-1-hex': {
        hex: '#2e192b',
        purpose: 'Decorative line (primary)',
        figmaName: 'Effect/Line/Primary',
    },
    '--line-color-2-hex': {
        hex: '#a58da5',
        purpose: 'Decorative line (accent)',
        figmaName: 'Effect/Line/Accent',
    },

    // ── Premium Backgrounds ───────────────────────────────────────
    '--premium-bg-light': {
        hex: '#f7f6f3',
        purpose: 'Premium bg light',
        figmaName: 'Background/Premium/Light',
    },
    '--premium-bg-mid': {
        hex: '#e9e2d8',
        purpose: 'Premium bg mid',
        figmaName: 'Background/Premium/Mid',
    },
    '--premium-bg-dark': {
        hex: '#d5cbb9',
        purpose: 'Premium bg dark',
        figmaName: 'Background/Premium/Dark',
    },
    '--premium-bg-warm': {
        hex: '#d4bc9b',
        purpose: 'Premium bg warm',
        figmaName: 'Background/Premium/Warm',
    },
    '--premium-bg-fallback-via': {
        hex: '#efece6',
        purpose: 'Premium fallback gradient via',
        figmaName: 'Background/Premium/FallbackVia',
    },
};

/** CSS variables that are NOT color tokens — skip during color normalization */
const NON_COLOR_VARS = new Set([
    '--font-heading',
    '--card-opacity',
    '--premium-bg-opacity',
    '--tw-gradient-stops',
    '--a',
    '--b',
    '--c',
    '--pb-hue',
    '--pb-shift-x',
    '--pb-shift-y',
    '--pb-tilt',
    '--motion-route-duration',
    '--motion-route-ease',
]);

// Tailwind spacing scale
const TW_SPACING: Record<string, string> = {
    '0': '0px',
    '0.5': '2px',
    '1': '4px',
    '1.5': '6px',
    '2': '8px',
    '2.5': '10px',
    '3': '12px',
    '3.5': '14px',
    '4': '16px',
    '5': '20px',
    '6': '24px',
    '7': '28px',
    '8': '32px',
    '9': '36px',
    '10': '40px',
    '11': '44px',
    '12': '48px',
    '14': '56px',
    '16': '64px',
    '18': '72px',
    '20': '80px',
    '24': '96px',
    '28': '112px',
    '32': '128px',
    '36': '144px',
    '40': '160px',
    '44': '176px',
    '48': '192px',
    '52': '208px',
    '56': '224px',
    '60': '240px',
    '64': '256px',
    '72': '288px',
    '80': '320px',
    '88': '352px',
    '96': '384px',
};

// Tailwind font-size scale
const TW_FONT_SIZE: Record<string, { size: string; lineHeight: string }> = {
    xs: { size: '0.75rem', lineHeight: '1rem' },
    sm: { size: '0.875rem', lineHeight: '1.25rem' },
    base: { size: '1rem', lineHeight: '1.5rem' },
    lg: { size: '1.125rem', lineHeight: '1.75rem' },
    xl: { size: '1.25rem', lineHeight: '1.75rem' },
    '2xl': { size: '1.5rem', lineHeight: '2rem' },
    '3xl': { size: '1.875rem', lineHeight: '2.25rem' },
    '4xl': { size: '2.25rem', lineHeight: '2.5rem' },
    '5xl': { size: '3rem', lineHeight: '1.1' },
    '6xl': { size: '3.75rem', lineHeight: '1.1' },
    '7xl': { size: '4.5rem', lineHeight: '1.1' },
    '8xl': { size: '6rem', lineHeight: '1.1' },
    '9xl': { size: '8rem', lineHeight: '1.1' },
};

// Tailwind border-radius
const TW_RADIUS: Record<string, string> = {
    none: '0',
    sm: '0.125rem',
    DEFAULT: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem',
    xl: '0.75rem',
    '2xl': '1rem',
    '3xl': '1.5rem',
    full: '9999px',
};

// Tailwind blur scale
const TW_BLUR: Record<string, string> = {
    none: '0',
    sm: '4px',
    DEFAULT: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    '2xl': '40px',
    '3xl': '64px',
};

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ColorToken {
    name: string;
    figmaName: string;
    hex: string;
    purpose: string;
    source: 'css-variable' | 'tailwind-class';
    occurrences: number;
}

interface TypographyToken {
    name: string;
    figmaName: string;
    fontSize: string;
    lineHeight: string;
    fontWeight: string;
    letterSpacing: string;
    source: string;
}

interface SpacingToken {
    name: string;
    figmaName: string;
    value: string;
    twClass: string;
    occurrences: number;
}

interface ShapeToken {
    name: string;
    figmaName: string;
    borderRadius: string;
    twClass: string;
    occurrences: number;
}

interface GlassEffectToken {
    name: string;
    figmaName: string;
    blur: string;
    twClass: string;
    occurrences: number;
}

interface ComponentTokenBinding {
    name: string;
    filePath: string;
    source: 'component' | 'page';
    tokens: TokenMappingResult;
}

interface ExtractionComponentLike {
    name: string;
    filePath: string;
    tailwindClasses: string[];
}

interface ExtractionPageLike {
    route?: string;
    filePath: string;
    tailwindClasses: string[];
}

interface NormalizedOutput {
    timestamp: string;
    sourceExtraction: string;
    normalized_ui: {
        totalTokensResolved: number;
        totalTokensUnresolved: number;
        unresolvedTokens: string[];
    };
    design_tokens: {
        colors: ColorToken[];
        typography: TypographyToken[];
        spacing: SpacingToken[];
        shape: ShapeToken[];
        glassEffects: GlassEffectToken[];
        componentBindings: ComponentTokenBinding[];
    };
}

// ---------------------------------------------------------------------------
// Normalization logic
// ---------------------------------------------------------------------------

function normalizeColors(
    cssVariables: Array<{ variable: string; occurrences: number }>,
    classFreq: Record<string, number>
): { tokens: ColorToken[]; unresolved: string[] } {
    const tokens: ColorToken[] = [];
    const unresolved: string[] = [];

    // Resolve CSS variables
    for (const { variable, occurrences } of cssVariables) {
        // Skip non-color variables and scanner artifacts (runs of dashes)
        if (NON_COLOR_VARS.has(variable) || /^-{3,}$/.test(variable)) {
            continue;
        }
        const tokenInfo = AMC_COLOR_TOKENS[variable];
        if (tokenInfo) {
            tokens.push({
                name: variable,
                figmaName: tokenInfo.figmaName,
                hex: tokenInfo.hex,
                purpose: tokenInfo.purpose,
                source: 'css-variable',
                occurrences,
            });
        } else {
            unresolved.push(variable);
        }
    }

    // Resolve color classes (bg-*, text-*, border-*)
    const colorClassPattern = /^(?:bg|text|border|ring|shadow|from|via|to)-(.+?)(?:\/\d+)?$/;
    for (const [cls, count] of Object.entries(classFreq)) {
        const match = colorClassPattern.exec(cls);
        if (match?.[1]) {
            const colorName = match[1];
            // Check if it references a known AMC token
            const varKey = `--${colorName}`;
            const tokenInfo = AMC_COLOR_TOKENS[varKey];
            if (tokenInfo) {
                // Avoid duplicates
                if (!tokens.find((t) => t.name === varKey && t.source === 'tailwind-class')) {
                    tokens.push({
                        name: cls,
                        figmaName: tokenInfo.figmaName,
                        hex: tokenInfo.hex,
                        purpose: tokenInfo.purpose,
                        source: 'tailwind-class',
                        occurrences: count,
                    });
                }
            }
        }
    }

    return { tokens: tokens.sort((a, b) => b.occurrences - a.occurrences), unresolved };
}

function normalizeTypography(classFreq: Record<string, number>): TypographyToken[] {
    const tokens: TypographyToken[] = [];

    for (const [cls, _count] of Object.entries(classFreq)) {
        // Font size
        const sizeMatch = cls.match(/^(?:md:|lg:|xl:|2xl:)?text-(.+)$/);
        if (sizeMatch?.[1] && TW_FONT_SIZE[sizeMatch[1]]) {
            const key = sizeMatch[1];
            const prefix = cls.includes(':') ? cls.split(':')[0] : 'default';
            const info = TW_FONT_SIZE[key];
            tokens.push({
                name: cls,
                figmaName: `Typography/${prefix}/${key}`,
                fontSize: info.size,
                lineHeight: info.lineHeight,
                fontWeight: '400',
                letterSpacing: '0',
                source: cls,
            });
        }

        // Font weight
        if (
            cls.match(/^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/)
        ) {
            const weightMap: Record<string, string> = {
                thin: '100',
                extralight: '200',
                light: '300',
                normal: '400',
                medium: '500',
                semibold: '600',
                bold: '700',
                extrabold: '800',
                black: '900',
            };
            const weight = cls.replace('font-', '');
            if (weightMap[weight]) {
                tokens.push({
                    name: cls,
                    figmaName: `Typography/Weight/${weight}`,
                    fontSize: 'inherit',
                    lineHeight: 'inherit',
                    fontWeight: weightMap[weight],
                    letterSpacing: '0',
                    source: cls,
                });
            }
        }

        // Letter spacing
        if (cls.match(/^tracking-(tighter|tight|normal|wide|wider|widest)$/)) {
            const spacingMap: Record<string, string> = {
                tighter: '-0.05em',
                tight: '-0.025em',
                normal: '0',
                wide: '0.025em',
                wider: '0.05em',
                widest: '0.1em',
            };
            const spacing = cls.replace('tracking-', '');
            if (spacingMap[spacing]) {
                tokens.push({
                    name: cls,
                    figmaName: `Typography/LetterSpacing/${spacing}`,
                    fontSize: 'inherit',
                    lineHeight: 'inherit',
                    fontWeight: 'inherit',
                    letterSpacing: spacingMap[spacing],
                    source: cls,
                });
            }
        }
    }

    return tokens;
}

function normalizeSpacing(classFreq: Record<string, number>): SpacingToken[] {
    const tokens: SpacingToken[] = [];
    const spacingPattern =
        /^(?:m|mx|my|mt|mr|mb|ml|p|px|py|pt|pr|pb|pl|gap|space-[xy])-(\d+(?:\.\d+)?)$/;

    for (const [cls, count] of Object.entries(classFreq)) {
        const match = spacingPattern.exec(cls);
        if (match?.[1] && TW_SPACING[match[1]]) {
            const value = TW_SPACING[match[1]];
            const property = cls.replace(/-\d+(?:\.\d+)?$/, '');
            tokens.push({
                name: cls,
                figmaName: `Spacing/${property}/${match[1]}`,
                value,
                twClass: cls,
                occurrences: count,
            });
        }
    }

    return tokens.sort((a, b) => b.occurrences - a.occurrences);
}

function normalizeShape(classFreq: Record<string, number>): ShapeToken[] {
    const tokens: ShapeToken[] = [];
    const radiusPattern = /^rounded(?:-(.+))?$/;

    for (const [cls, count] of Object.entries(classFreq)) {
        const match = radiusPattern.exec(cls);
        if (match) {
            const key = match[1] ?? 'DEFAULT';
            // Handle custom values like rounded-[2rem]
            if (key.startsWith('[') && key.endsWith(']')) {
                tokens.push({
                    name: cls,
                    figmaName: `Shape/Radius/Custom/${key.slice(1, -1)}`,
                    borderRadius: key.slice(1, -1),
                    twClass: cls,
                    occurrences: count,
                });
            } else if (TW_RADIUS[key]) {
                tokens.push({
                    name: cls,
                    figmaName: `Shape/Radius/${key}`,
                    borderRadius: TW_RADIUS[key],
                    twClass: cls,
                    occurrences: count,
                });
            }
        }
    }

    return tokens.sort((a, b) => b.occurrences - a.occurrences);
}

function normalizeGlassEffects(classFreq: Record<string, number>): GlassEffectToken[] {
    const tokens: GlassEffectToken[] = [];
    const blurPattern = /^(?:backdrop-)?blur(?:-(.+))?$/;

    for (const [cls, count] of Object.entries(classFreq)) {
        const match = blurPattern.exec(cls);
        if (match) {
            const key = match[1] ?? 'DEFAULT';
            const isBackdrop = cls.startsWith('backdrop-');
            if (TW_BLUR[key]) {
                tokens.push({
                    name: cls,
                    figmaName: `Effect/${isBackdrop ? 'BackdropBlur' : 'Blur'}/${key}`,
                    blur: TW_BLUR[key],
                    twClass: cls,
                    occurrences: count,
                });
            }
        }
    }

    return tokens.sort((a, b) => b.occurrences - a.occurrences);
}

function buildComponentBindings(
    components: ExtractionComponentLike[] = [],
    pages: ExtractionPageLike[] = []
): ComponentTokenBinding[] {
    const bindings: ComponentTokenBinding[] = [];

    for (const component of components) {
        bindings.push({
            name: component.name,
            filePath: component.filePath,
            source: 'component',
            tokens: mapTailwindToTokens(component.tailwindClasses),
        });
    }

    for (const page of pages) {
        bindings.push({
            name: page.route || path.basename(path.dirname(page.filePath)) || page.filePath,
            filePath: page.filePath,
            source: 'page',
            tokens: mapTailwindToTokens(page.tailwindClasses),
        });
    }

    return bindings.filter((binding) =>
        Object.values(binding.tokens).some((categoryTokens) => categoryTokens.length > 0)
    );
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

async function main(): Promise<NormalizedOutput> {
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

    console.log(`[normalize_tokens] Input: ${path.relative(PROJECT_ROOT, inputFile)}`);

    const rawContent = await readFile(inputFile, 'utf-8');
    const extraction = JSON.parse(rawContent);

    // Normalize each token category
    const { tokens: colorTokens, unresolved } = normalizeColors(
        extraction.design_tokens?.cssVariables ?? [],
        extraction.design_tokens?.tailwindClassFrequency ?? {}
    );
    const typographyTokens = normalizeTypography(
        extraction.design_tokens?.tailwindClassFrequency ?? {}
    );
    const spacingTokens = normalizeSpacing(extraction.design_tokens?.tailwindClassFrequency ?? {});
    const shapeTokens = normalizeShape(extraction.design_tokens?.tailwindClassFrequency ?? {});
    const glassEffects = normalizeGlassEffects(
        extraction.design_tokens?.tailwindClassFrequency ?? {}
    );
    const componentBindings = buildComponentBindings(
        extraction.components ?? [],
        extraction.pages ?? []
    );

    const totalResolved =
        colorTokens.length +
        typographyTokens.length +
        spacingTokens.length +
        shapeTokens.length +
        glassEffects.length;

    const result: NormalizedOutput = {
        timestamp: new Date().toISOString(),
        sourceExtraction: path.relative(PROJECT_ROOT, inputFile),
        normalized_ui: {
            totalTokensResolved: totalResolved,
            totalTokensUnresolved: unresolved.length,
            unresolvedTokens: unresolved,
        },
        design_tokens: {
            colors: colorTokens,
            typography: typographyTokens,
            spacing: spacingTokens,
            shape: shapeTokens,
            glassEffects,
            componentBindings,
        },
    };

    // Write output
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outputFile = path.join(TOKENS_OUTPUT_ROOT, `normalized-${timestamp}.json`);

    if (isDryRun) {
        console.log(
            `[normalize_tokens] DRY RUN — would write to ${path.relative(PROJECT_ROOT, outputFile)}`
        );
    } else {
        await mkdir(TOKENS_OUTPUT_ROOT, { recursive: true });
        await writeFile(outputFile, JSON.stringify(result, null, 2), 'utf-8');
        console.log(`[normalize_tokens] Output: ${path.relative(PROJECT_ROOT, outputFile)}`);
    }

    console.log(`[normalize_tokens] Colors: ${colorTokens.length}`);
    console.log(`[normalize_tokens] Typography: ${typographyTokens.length}`);
    console.log(`[normalize_tokens] Spacing: ${spacingTokens.length}`);
    console.log(`[normalize_tokens] Shape: ${shapeTokens.length}`);
    console.log(`[normalize_tokens] Glass Effects: ${glassEffects.length}`);
    console.log(`[normalize_tokens] Component Bindings: ${componentBindings.length}`);
    console.log(`[normalize_tokens] Resolved: ${totalResolved}, Unresolved: ${unresolved.length}`);

    if (unresolved.length > 0) {
        console.warn(`[normalize_tokens] WARNING — Unresolved tokens: ${unresolved.join(', ')}`);
    }

    return result;
}

main().catch((err) => {
    console.error('[normalize_tokens] FATAL:', err);
    process.exit(1);
});

export type {
    NormalizedOutput,
    ColorToken,
    TypographyToken,
    SpacingToken,
    ShapeToken,
    GlassEffectToken,
    ComponentTokenBinding,
};
