import type { ProcedureCategory as DbProcedureCategory } from '@/services/adminApi';

export type ProcedureCategoryVisual = {
    key: string;
    name: string;
    iconUrl?: string;
    backgroundImageUrl?: string;
};

const DEFAULT_CATEGORY_ICON_BY_MATCH_KEY: Readonly<Record<string, string>> = {
    inne: '/inne-icon.png',
    konsultacje: '/images/logos/client_1848755.png',
};

export function normalizeProcedureCategoryName(name: string | null | undefined): string {
    if (!name) return 'Inne';
    const trimmed = name.trim();
    return trimmed || 'Inne';
}

export function getProcedureCategoryMatchKey(name: string | null | undefined): string {
    return normalizeProcedureCategoryName(name)
        .replace(/\s+/g, ' ')
        .toLocaleLowerCase('pl-PL')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '');
}

export function buildProcedureCategoryVisualMap(
    categories: DbProcedureCategory[]
): Map<string, ProcedureCategoryVisual> {
    const visuals = new Map<string, ProcedureCategoryVisual>();

    categories.forEach((category) => {
        const matchKey = getProcedureCategoryMatchKey(category.name);
        visuals.set(matchKey, {
            key: category.slug,
            name: normalizeProcedureCategoryName(category.name),
            iconUrl: category.icon_url || DEFAULT_CATEGORY_ICON_BY_MATCH_KEY[matchKey],
            backgroundImageUrl: category.background_image_url,
        });
    });

    return visuals;
}

export function findProcedureCategoryVisual(
    categoryName: string | null | undefined,
    categories: DbProcedureCategory[]
): ProcedureCategoryVisual | null {
    const matchKey = getProcedureCategoryMatchKey(categoryName);
    const visual = buildProcedureCategoryVisualMap(categories).get(matchKey);
    if (visual) return visual;

    const fallbackIconUrl = DEFAULT_CATEGORY_ICON_BY_MATCH_KEY[matchKey];
    if (!fallbackIconUrl) return null;

    return {
        key: matchKey,
        name: normalizeProcedureCategoryName(categoryName),
        iconUrl: fallbackIconUrl,
    };
}
