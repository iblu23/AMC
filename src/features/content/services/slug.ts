/**
 * Content Domain — Consolidated slug generation utility.
 *
 * Canonical implementation used across all content sub-domains.
 * Handles Polish/German/accented character transliteration.
 */
export function generateSlug(title: string, maxLength = 100): string {
    return title
        .toLowerCase()
        .replace(/[ąàáâãäå]/g, 'a')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[ìíîï]/g, 'i')
        .replace(/[ółòóôõö]/g, 'o')
        .replace(/[ùúûü]/g, 'u')
        .replace(/[ćçč]/g, 'c')
        .replace(/[ńñ]/g, 'n')
        .replace(/[śšş]/g, 's')
        .replace(/[źżž]/g, 'z')
        .replace(/[łľ]/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, maxLength);
}
