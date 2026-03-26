import { clsx, type ClassValue } from 'clsx';

export type TokenMap = {
    colors: Record<string, string>;
    spacing: Record<string, string>;
    radius: Record<string, string>;
    typography: Record<string, string>;
};

export type TokenCategory = keyof TokenMap;

export type TokenMappingResult = {
    colors: string[];
    spacing: string[];
    radius: string[];
    typography: string[];
};

export const tokenMap: TokenMap = {
    colors: {
        'bg-primary': 'color.primary',
        'bg-secondary': 'color.secondary',
        'bg-gradient-purple': 'color.gradient.purple',
        'text-white': 'color.onPrimary',
    },
    spacing: {
        'px-4': 'spacing.sm',
        'px-6': 'spacing.md',
        'px-8': 'spacing.lg',
        'px-12': 'spacing.xl',
        'py-3': 'spacing.sm',
        'py-4': 'spacing.md',
        'py-6': 'spacing.lg',
    },
    radius: {
        'rounded-full': 'radius.full',
        'rounded-lg': 'radius.lg',
    },
    typography: {
        'text-xl': 'typography.lg',
    },
};

function splitClasses(className: ClassValue): string[] {
    const normalized = clsx(className).trim();
    if (!normalized) {
        return [];
    }

    return normalized
        .split(/\s+/)
        .map((token) => token.trim())
        .filter(Boolean);
}

function dedupePreservingOrder(values: string[]): string[] {
    const seen = new Set<string>();
    const unique: string[] = [];

    for (const value of values) {
        if (!seen.has(value)) {
            seen.add(value);
            unique.push(value);
        }
    }

    return unique;
}

export function mapTailwindToTokens(className: ClassValue): TokenMappingResult {
    const classes = splitClasses(className);
    const result: TokenMappingResult = {
        colors: [],
        spacing: [],
        radius: [],
        typography: [],
    };

    for (const cls of classes) {
        for (const category of Object.keys(tokenMap) as TokenCategory[]) {
            const mappedToken = tokenMap[category][cls];
            if (mappedToken) {
                result[category].push(mappedToken);
            }
        }
    }

    return {
        colors: dedupePreservingOrder(result.colors),
        spacing: dedupePreservingOrder(result.spacing),
        radius: dedupePreservingOrder(result.radius),
        typography: dedupePreservingOrder(result.typography),
    };
}
