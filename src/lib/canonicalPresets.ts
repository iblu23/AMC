/**
 * Canonical URL presets and logic helpers.
 * Supports self-canonical, cross-locale delegation, and parameter-stripping.
 */

export type CanonicalPresetType = 'self' | 'cross-locale' | 'parameter-strip' | 'custom';

export interface CanonicalPreset {
    type: CanonicalPresetType;
    label: string;
    description: string;
    applyRule: (url: string, locale: string) => string;
}

/**
 * Self-canonical: each page points to itself (default).
 */
export const PRESET_SELF_CANONICAL: CanonicalPreset = {
    type: 'self',
    label: 'Self-Canonical (Default)',
    description: 'Each page points to itself, regardless of locale or parameters.',
    applyRule: (url: string, _locale: string) => {
        // Remove tracking parameters
        const clean = stripTrackingParams(url);
        return clean || url;
    },
};

/**
 * Cross-locale canonical: all locales of a page point to primary locale (e.g., /en/).
 */
export const PRESET_CROSS_LOCALE_CANONICAL: CanonicalPreset = {
    type: 'cross-locale',
    label: 'Cross-Locale (Primary Locale)',
    description: 'All locale variants point to the primary (English) version to avoid duplication.',
    applyRule: (url: string, _locale: string) => {
        try {
            const isAbsolute = url.includes('://');
            const urlObj = new URL(url, 'https://example.com');
            const pattern = /^\/(pl|de|en)(?:\/|$)/;
            urlObj.pathname = urlObj.pathname.replace(pattern, '/en/');
            
            const result = stripTrackingParams(urlObj.toString());
            if (!isAbsolute) {
                const resObj = new URL(result, 'https://example.com');
                let path = resObj.pathname;
                if (resObj.search) path += resObj.search;
                if (resObj.hash) path += resObj.hash;
                return path;
            }
            return result;
        } catch {
            return url;
        }
    },
};

/**
 * Parameter-strip canonical: canonical excludes all tracking/session parameters.
 */
export const PRESET_PARAMETER_STRIP_CANONICAL: CanonicalPreset = {
    type: 'parameter-strip',
    label: 'Parameter Strip',
    description: 'Canonical excludes tracking parameters (utm_*, gclid, fbclid, etc.).',
    applyRule: (url: string, _locale: string) => {
        return stripTrackingParams(url) || url;
    },
};

/**
 * Strip tracking and session parameters from URL.
 * Common parameters: utm_*, gclid, fbclid, si, _ga, sessionid, ref, etc.
 */
export function stripTrackingParams(url: string): string {
    if (!url) return url;
    try {
        const isAbsolute = url.includes('://');
        const urlObj = new URL(url, 'https://example.com');
        const trackingParams = [
            // UTM parameters
            'utm_source',
            'utm_medium',
            'utm_campaign',
            'utm_content',
            'utm_term',
            'utm_cid',
            'utm_reader',
            'utm_referrer',
            'utm_name',
            'utm_social',
            'utm_social-type',
            // Paid search
            'gclid',
            'fbclid',
            'msclkid',
            'dclid',
            'gclsrc',
            'yclid',
            // Session/tracking
            'si',
            '_ga',
            '_gid',
            'sessionid',
            'sessionKey',
            'ref',
            'referer',
            'source',
            'origin',
            'mc_cid',
            'mc_eid',
            'hsa_acc',
            'hsa_cam',
            'hsa_grp',
            'hsa_ad',
            'hsa_src',
            'hsa_tgt',
            'hsa_kw',
            'hsa_mt',
            'hsa_net',
            'hsa_ver',
            '_hsenc',
            '_hsmi',
            'fb_action_ids',
            'fb_action_types',
            'fb_source',
            'rb_clickid',
            's_kwcid',
        ];

        trackingParams.forEach((param) => {
            urlObj.searchParams.delete(param);
        });

        if (isAbsolute) {
            return urlObj.toString();
        }

        // Reconstruct URL (pathname + search + hash)
        let result = urlObj.pathname;
        if (urlObj.search) result += urlObj.search;
        if (urlObj.hash) result += urlObj.hash;
        return result.startsWith('/') ? result : '/' + result;
    } catch {
        // If URL parsing fails, return as-is
        return url;
    }
}

/**
 * Detect likely canonical pattern from current page.
 * Returns preset type if pattern matches known convention.
 */
export function detectCanonicalPattern(canonicalUrl: string, pageUrl: string): CanonicalPresetType {
    if (!canonicalUrl || !pageUrl) return 'self';

    try {
        const cleanPage = stripTrackingParams(pageUrl);
        const cleanCanonical = stripTrackingParams(canonicalUrl);

        const pageObj = new URL(pageUrl, 'https://example.com');
        const canonicalObj = new URL(canonicalUrl, 'https://example.com');

        const pattern = /^\/(pl|de|en)(?:\/|$)/;
        const pageLocaleMatch = pageObj.pathname.match(pattern);
        const canonicalLocaleMatch = canonicalObj.pathname.match(pattern);

        const pageLocale = pageLocaleMatch ? pageLocaleMatch[1] : null;
        const canonicalLocale = canonicalLocaleMatch ? canonicalLocaleMatch[1] : null;

        // If canonical changes locale from non-en to en
        if (pageLocale && pageLocale !== 'en' && canonicalLocale === 'en') {
            return 'cross-locale';
        }

        // If they match after stripping, it's either parameter-strip or self
        if (cleanCanonical === cleanPage) {
            // If the original URLs were different, but cleaned are same, it stripped something
            if (canonicalUrl !== pageUrl) {
                return 'parameter-strip';
            }
            return 'self';
        }

        return 'custom';
    } catch {
        return 'self';
    }
}

/**
 * Generate canonical URL examples for a given template.
 */
export function generateCanonicalExamples(
    pageBase: string,
    locale: string,
    preset: CanonicalPreset
): Array<{ page: string; canonical: string }> {
    const examples = [];

    // Example 1: Base URL
    const baseUrl = `https://advanced.com.pl${pageBase}`;
    examples.push({
        page: baseUrl,
        canonical: preset.applyRule(baseUrl, locale),
    });

    // Example 2: With parameters
    const withParams = `${baseUrl}?utm_source=google&utm_partner=affiliate_123`;
    examples.push({
        page: withParams,
        canonical: preset.applyRule(withParams, locale),
    });

    // Example 3: With hash (should preserve)
    const withHash = `${baseUrl}#reviews`;
    examples.push({
        page: withHash,
        canonical: preset.applyRule(withHash, locale),
    });

    return examples;
}

/**
 * All available presets.
 */
export const ALL_CANONICAL_PRESETS = [
    PRESET_SELF_CANONICAL,
    PRESET_CROSS_LOCALE_CANONICAL,
    PRESET_PARAMETER_STRIP_CANONICAL,
] as const;
