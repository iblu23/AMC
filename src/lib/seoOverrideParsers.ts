/**
 * Shared parsing helpers for SEO override JSON payloads.
 *
 * Single source of truth for:
 * - JSON-LD text parsing
 * - hreflang override map parsing
 * - hreflang override merging
 */

/**
 * Parse a JSON document from textarea input.
 * Returns null for empty/invalid payloads.
 */
export function parseJsonDocument(rawJson: string): unknown | null {
    const trimmed = rawJson.trim();
    if (!trimmed) return null;

    try {
        return JSON.parse(trimmed);
    } catch {
        return null;
    }
}

/**
 * Parse a hreflang override map from textarea input.
 * Accepted shape: { "pl": "https://...", "x-default": "https://..." }
 */
export function parseHreflangOverrideMap(
    rawHreflangOverrides: string
): Record<string, string> | null {
    const parsed = parseJsonDocument(rawHreflangOverrides);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

    const result: Record<string, string> = {};
    for (const [rawKey, rawValue] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof rawValue !== 'string') continue;

        const key = rawKey.trim();
        const value = rawValue.trim();
        if (!key || !value) continue;

        result[key] = value;
    }

    return Object.keys(result).length > 0 ? result : null;
}

/**
 * Merge admin-provided hreflang overrides over generated defaults.
 */
export function mergeHreflangOverrideMap(
    generatedHreflang: Record<string, string>,
    overrides: Record<string, string> | null
): Record<string, string> {
    if (!overrides) return generatedHreflang;
    return { ...generatedHreflang, ...overrides };
}
