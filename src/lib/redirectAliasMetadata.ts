import type { Metadata } from 'next';
import { buildCanonicalUrl } from '@/lib/seoConfig';
import { toLocalePrefixedPath } from '@/lib/localePublicPaths';

/**
 * Metadata for legacy alias routes that 301 to a canonical destination.
 * Declares the target URL as canonical and blocks indexing of the alias path.
 */
export function buildRedirectAliasMetadata(
    locale: string,
    destinationInternalPath: string
): Metadata {
    const canonicalUrl = buildCanonicalUrl(toLocalePrefixedPath(destinationInternalPath, locale), locale);

    return {
        alternates: { canonical: canonicalUrl },
        robots: { index: false, follow: true },
    };
}
