/**
 * Client-safe sitemap format helpers (no server-only imports).
 */

/**
 * Detects flattened paste/export text (URL + lastmod + changefreq + priority) with no XML tags.
 */
export function looksLikeFlattenedSitemapText(content: string): boolean {
    const trimmed = content.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('<?xml') || trimmed.startsWith('<urlset') || trimmed.startsWith('<sitemapindex')) {
        return false;
    }
    return trimmed.includes('https://') && !/<\s*(?:urlset|url|loc)\b/i.test(trimmed);
}
