export function toTaxonomyTranslationKey(value: string): string {
    return value
        .trim()
        .toLocaleLowerCase('pl-PL')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_+/g, '_');
}

export type ManagedTaxonomyLocale = 'pl' | 'en' | 'de';

export type ManagedTaxonomyLocaleLabels = Partial<Record<ManagedTaxonomyLocale, string>>;

export type ManagedTaxonomyLocaleLabelInput = Partial<
    Record<ManagedTaxonomyLocale, string | null | undefined>
>;

export function normalizeManagedTaxonomyLabels(
    labels: ManagedTaxonomyLocaleLabelInput | null | undefined
): ManagedTaxonomyLocaleLabels | null {
    if (!labels) {
        return null;
    }

    const normalized = (
        Object.entries(labels) as Array<[ManagedTaxonomyLocale, string | undefined]>
    ).reduce<ManagedTaxonomyLocaleLabels>((acc, [locale, value]) => {
        if (typeof value !== 'string') {
            return acc;
        }

        const trimmed = value.trim();
        if (!trimmed) {
            return acc;
        }

        acc[locale] = trimmed;
        return acc;
    }, {});

    return Object.keys(normalized).length > 0 ? normalized : null;
}

export function resolveManagedTaxonomyLabel(
    labels: ManagedTaxonomyLocaleLabels | null | undefined,
    locale: ManagedTaxonomyLocale,
    fallbackLabel: string
): string {
    const normalized = normalizeManagedTaxonomyLabels(labels);
    if (!normalized) {
        return fallbackLabel;
    }

    return normalized[locale] || fallbackLabel;
}
