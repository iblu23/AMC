/**
 * Category Metadata Schema
 * -----------------------------------------------------------------
 * Source of truth for the "self-describing" category subtitles that
 * turn ambiguous labels ("Piersi") into intent-clear entries
 * ("Piersi: Powiększanie, lifting, redukcja").
 *
 * Fallback chain resolved by `resolveCategorySubtitle()`:
 *
 *   1. Curated editorial subtitle (`CATEGORY_METADATA`) — highest
 *      priority, lets product/content teams own the voice.
 *   2. Admin-configured description stored on the procedure_categories
 *      row (`description`) — enables non-code updates.
 *   3. Auto-synthesized list of the category's subcategory labels
 *      ("Powiększanie, lifting, redukcja") — ensures every category
 *      has *some* context even without curation.
 *   4. `null` — renderer should simply hide the subtitle slot
 *      (graceful degradation, never show a broken/empty line).
 *
 * The map is keyed by the `getProcedureCategoryMatchKey` normalization
 * (NFKD-folded, diacritic-stripped, lowercased) so entries stay
 * resilient to casing and Polish diacritics drift between the DB and
 * locale files.
 */

import {
    getProcedureCategoryMatchKey,
    normalizeProcedureCategoryName,
} from '@/lib/procedureCategoryVisuals';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface CategoryMetadataEntry {
    /** Curated subtitle rendered under the category title. */
    subtitle?: string;
    /**
     * Optional keywords for future search weighting / analytics; not
     * consumed by the current UI but preserved in the schema so the
     * structure remains scalable without breaking changes.
     */
    keywords?: readonly string[];
    /**
     * When `true`, the category renders its procedures flat (no
     * intermediate subcategory accordion) regardless of how many
     * distinct subcategory labels appear. Used for categories where
     * an additional nesting level adds friction without information.
     */
    preferFlatHierarchy?: boolean;
}

export type CategoryMetadataMap = Readonly<Record<string, CategoryMetadataEntry>>;

/* ── Curated overrides ─────────────────────────────────────────────── */

/**
 * Keyed by the normalized match key returned by
 * `getProcedureCategoryMatchKey`. Keep entries concise (≤ 70 chars)
 * and lead with the most recognisable procedure families so the
 * subtitle acts as a scannable index.
 */
export const CATEGORY_METADATA: CategoryMetadataMap = {
    piersi: {
        subtitle: 'Powiększanie, lifting, redukcja',
        keywords: ['powiększanie', 'lifting', 'redukcja', 'implanty'],
    },
    twarz: {
        subtitle: 'Lifting twarzy, korekta nosa, powieki, uszy',
        keywords: ['facelifting', 'rinoplastyka', 'blefaroplastyka', 'otoplastyka'],
    },
    'cialo': {
        subtitle: 'Brzuch, uda, ramiona, liposukcja',
        keywords: ['abdominoplastyka', 'liposukcja', 'plastyka ramion', 'thigh lift'],
    },
    'chirurgia plastyczna': {
        subtitle: 'Precyzyjne zabiegi modelujące sylwetkę i rysy twarzy',
        keywords: ['plastyka', 'sylwetka', 'lifting'],
    },
    'chirurgia ogolna': {
        subtitle: 'Przepukliny, guzki, drobne zabiegi operacyjne',
        keywords: ['przepuklina', 'guzek', 'hernia'],
    },
    'medycyna estetyczna': {
        subtitle: 'Nici, kwas hialuronowy, botulina, mezoterapia',
        keywords: ['kwas hialuronowy', 'botulina', 'mezoterapia', 'nici'],
    },
    'ginekologia estetyczna': {
        subtitle: 'Labioplastyka, rewitalizacja laserowa, odmładzanie intymne',
        keywords: ['labioplastyka', 'rewitalizacja', 'laser'],
    },
    laryngologia: {
        subtitle: 'Zabiegi gardła, nosa i uszu',
        keywords: ['gardło', 'nos', 'uszy'],
    },
    ortopedia: {
        subtitle: 'Leczenie stawów, urazów sportowych i rehabilitacja',
        keywords: ['stawy', 'kontuzje', 'rehabilitacja'],
    },
    konsultacje: {
        subtitle: 'Pierwsze wizyty oraz konsultacje kwalifikacyjne',
        keywords: ['konsultacja', 'pierwsza wizyta'],
        preferFlatHierarchy: true,
    },
    inne: {
        subtitle: 'Pozostałe zabiegi',
        preferFlatHierarchy: true,
    },
} satisfies CategoryMetadataMap;

/* ── Public API ────────────────────────────────────────────────────── */

/**
 * Fixes subtitle fragments that were typed with Caps Lock on (first letter
 * lower, rest upper: `gINEKOLOGIA`) and ALL CAPS tokens (`UROLOGIA`), which
 * otherwise degrade into `uROLOGIA` when we only decapitalise the first
 * character for comma-separated hint lists.
 */
function normalizeSubtitleWordToken(token: string, locale: string): string {
    if (token.length < 2) return token;
    const c0 = token[0]!;
    const c1 = token[1]!;
    const isLl = (c: string) =>
        c === c.toLocaleLowerCase(locale) && c !== c.toLocaleUpperCase(locale);
    const isLu = (c: string) =>
        c === c.toLocaleUpperCase(locale) && c !== c.toLocaleLowerCase(locale);

    if (isLl(c0) && isLu(c1)) {
        return c0.toLocaleUpperCase(locale) + token.slice(1).toLocaleLowerCase(locale);
    }

    const letters = [...token].filter((c) => /\p{L}/u.test(c));
    if (letters.length >= 2) {
        const allUpper = letters.every((c) => isLu(c));
        if (allUpper) {
            return (
                token.charAt(0).toLocaleUpperCase(locale) + token.slice(1).toLocaleLowerCase(locale)
            );
        }
    }
    return token;
}

/** Runs {@link normalizeSubtitleWordToken} across each letter run in `text`. */
function normalizeSubtitleFreeText(text: string, locale: string): string {
    return text.replace(/[\p{L}][\p{L}\p{M}]*/gu, (word) => normalizeSubtitleWordToken(word, locale));
}

export interface ResolveCategorySubtitleOptions {
    /** Description pulled from the `procedure_categories.description` row. */
    dbDescription?: string | null;
    /**
     * Distinct subcategory labels for this category (in display order).
     * When present, used to auto-synthesize a subtitle when no curated
     * or admin-provided copy exists.
     */
    subcategoryLabels?: readonly string[];
    /** Metadata source; defaults to `CATEGORY_METADATA`. */
    metadata?: CategoryMetadataMap;
    /** Maximum number of subcategory hints to emit. Defaults to 4. */
    maxSubcategoryHints?: number;
    /** Locale for lowercase transformation. Defaults to `pl-PL`. */
    locale?: string;
}

/**
 * Look up a `CategoryMetadataEntry` by the category's display name,
 * using the same normalization that drives icon matching. Returns
 * `null` when no curated entry exists.
 */
export function getCategoryMetadataEntry(
    categoryName: string | null | undefined,
    metadata: CategoryMetadataMap = CATEGORY_METADATA
): CategoryMetadataEntry | null {
    const key = getProcedureCategoryMatchKey(categoryName);
    return metadata[key] ?? null;
}

/**
 * Resolves the subtitle for a category by walking the fallback chain.
 */
export function resolveCategorySubtitle(
    categoryName: string | null | undefined,
    options: ResolveCategorySubtitleOptions = {}
): string | null {
    const locale = options.locale ?? 'pl-PL';
    const metadataMap = options.metadata ?? CATEGORY_METADATA;
    const curated = getCategoryMetadataEntry(categoryName, metadataMap)?.subtitle?.trim();
    if (curated) return curated;

    const dbDescriptionRaw = options.dbDescription?.trim();
    if (dbDescriptionRaw) {
        const dbDescription = normalizeSubtitleFreeText(dbDescriptionRaw, locale);
        // Keep subtitles scannable; truncate excessively long admin copy.
        if (dbDescription.length <= 96) return dbDescription;
        const truncated = dbDescription.slice(0, 93).trimEnd();
        return `${truncated}…`;
    }

    const hints = (options.subcategoryLabels ?? [])
        .map((label) => label?.trim() ?? '')
        .filter((label) => label.length > 0);

    if (hints.length > 0) {
        const limit = options.maxSubcategoryHints ?? 4;
        const capped = hints
            .slice(0, limit)
            .map((label) => normalizeSubtitleFreeText(label, locale));
        const list = capped
            .map((label, idx) =>
                idx === 0 ? label : label.charAt(0).toLocaleLowerCase(locale) + label.slice(1)
            )
            .join(', ');
        return hints.length > limit ? `${list}…` : list;
    }

    return null;
}

/**
 * Answers whether a given category should collapse its intermediate
 * subcategory level by default. Honours:
 *   • explicit `preferFlatHierarchy` from curated metadata
 *   • the fallback "Inne" / uncategorized bucket
 *   • categories that only contain a single (or fallback-only)
 *     subcategory bucket (always flat, since there is nothing to nest).
 */
export function shouldPreferFlatHierarchy(
    categoryName: string | null | undefined,
    subcategoryGroupCount: number,
    metadata: CategoryMetadataMap = CATEGORY_METADATA
): boolean {
    if (subcategoryGroupCount <= 1) return true;
    const entry = getCategoryMetadataEntry(categoryName, metadata);
    return entry?.preferFlatHierarchy === true;
}

/**
 * Utility so callers (tests, Storybook fixtures) can safely resolve
 * a display name with the same normalization path used by the resolver.
 */
export function resolveCategoryDisplayName(categoryName: string | null | undefined): string {
    return normalizeProcedureCategoryName(categoryName);
}
