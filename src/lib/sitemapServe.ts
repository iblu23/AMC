import 'server-only';

import { loadCustomSitemapXml } from '@/lib/globalSeoConfig.server';
import { looksLikeFlattenedSitemapText } from '@/lib/sitemapFormat';
import { validateSitemapXml } from '@/lib/sitemapValidator';

export { looksLikeFlattenedSitemapText } from '@/lib/sitemapFormat';

export function isServeableSitemapXml(content: string): boolean {
    const trimmed = content.trim();
    if (!trimmed) return false;
    if (looksLikeFlattenedSitemapText(trimmed)) return false;
    return validateSitemapXml(trimmed).valid;
}

export interface ResolvedSitemapBody {
    xml: string;
    source: 'generated' | 'custom';
    rejectedCustomOverride: boolean;
}

/**
 * Prefer a valid custom override; otherwise generate. Never serve flattened plain-text overrides.
 */
export async function resolveSitemapBody(
    segment: string,
    generate: () => Promise<string>
): Promise<ResolvedSitemapBody> {
    const generated = (await generate()).trim();
    const custom = await loadCustomSitemapXml(segment);

    if (custom?.xml) {
        const candidate = custom.xml.trim();
        if (isServeableSitemapXml(candidate)) {
            return { xml: candidate, source: 'custom', rejectedCustomOverride: false };
        }
    }

    return {
        xml: generated,
        source: 'generated',
        rejectedCustomOverride: Boolean(custom?.xml),
    };
}

export const SITEMAP_XML_HEADERS = {
    'Content-Type': 'application/xml; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
} as const;
