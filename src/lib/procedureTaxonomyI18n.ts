type TranslateFn = (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;

function toProcedureTaxonomyTranslationKey(value: string | null | undefined): string {
    if (!value) return '';

    return value
        .trim()
        .toLocaleLowerCase('pl-PL')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_+/g, '_');
}

function resolveProcedureTaxonomyCopy(
    t: TranslateFn,
    baseKey: string,
    candidates: Array<string | null | undefined>,
    fallback = ''
): string {
    for (const candidate of candidates) {
        const translationKey = toProcedureTaxonomyTranslationKey(candidate);
        if (!translationKey) {
            continue;
        }

        const value = t(`${baseKey}.${translationKey}`, { defaultValue: '' }).trim();
        if (value) {
            return value;
        }
    }

    return fallback;
}

export function resolveProcedureCategoryTitle(
    t: TranslateFn,
    candidates: Array<string | null | undefined>,
    fallback: string
): string {
    return resolveProcedureTaxonomyCopy(
        t,
        'proceduresDetailed.categoryTitles',
        candidates,
        fallback
    );
}

export function resolveProcedureCategoryDescription(
    t: TranslateFn,
    candidates: Array<string | null | undefined>
): string {
    return resolveProcedureTaxonomyCopy(t, 'proceduresDetailed.categoryDescriptions', candidates);
}

export function resolveProcedureSubcategoryTitle(
    t: TranslateFn,
    candidates: Array<string | null | undefined>,
    fallback: string
): string {
    return resolveProcedureTaxonomyCopy(
        t,
        'proceduresDetailed.subcategoryTitles',
        candidates,
        fallback
    );
}
