/**
 * Locale-aware public URL paths (aligned with `src/app/i18n/routing.ts` pathnames).
 *
 * Internal canonical paths use normalized segments (/procedures, /news, …).
 * Polish URLs use Polish slugs (/zabiegi, /aktualnosci, …); en/de use localized English slugs.
 *
 * Procedure + location pages live only under `zabiegi/[slug]/[location]` (no `/procedures/.../...` route),
 * so three-segment procedure paths must emit `/[locale]/zabiegi/...` for every locale.
 */

import {
    LOCALE_MAP,
    SUPPORTED_LANGUAGES,
    X_DEFAULT_SITE_URL,
    buildCanonicalUrl,
    getSiteUrlForLocale,
} from '@/lib/seoConfig';

/** Same mapping as `normalizeSectionPath` in `generatePageMetadata.ts` — Polish → internal English segments. */
export const LEGACY_SECTION_MAP: Array<[string, string]> = [
    ['/aktualnosci', '/news'],
    ['/zabiegi', '/procedures'],
    ['/dla-pacjentow', '/patients'],
    ['/zespol', '/team'],
];

const PL_SEGMENT_BY_INTERNAL: Array<[string, string]> = [
    ['/procedures', '/zabiegi'],
    ['/news', '/aktualnosci'],
    ['/patients', '/dla-pacjentow'],
    ['/team', '/zespol'],
];

function stripLocalePrefix(path: string): string {
    const match = path.match(/^\/(pl|en|de)(\/.*|$)/);
    if (match) {
        return match[2] && match[2].length > 0 ? match[2] : '/';
    }
    return path.startsWith('/') ? path : `/${path}`;
}

/** Map legacy Polish path segments to internal normalized segments. */
function applyLegacyToInternal(path: string): string {
    let normalized = path.startsWith('/') ? path : `/${path}`;
    if (normalized === '') {
        normalized = '/';
    }

    const segments = normalized.split('/').filter(Boolean);
    if (segments.length >= 3) {
        const [section, ...rest] = segments;
        // News×location intersections live under /blog/…, not /news/… or /aktualnosci/…
        if (section === 'aktualnosci' || section === 'news') {
            return `/blog/${rest.join('/')}`;
        }
        // Staff×location intersections live under /staff/…, not /zespol/… or /team/…
        if (section === 'zespol' || section === 'team') {
            return `/staff/${rest.join('/')}`;
        }
    }

    for (const [legacyPrefix, targetPrefix] of LEGACY_SECTION_MAP) {
        if (normalized === legacyPrefix || normalized.startsWith(`${legacyPrefix}/`)) {
            return `${targetPrefix}${normalized.slice(legacyPrefix.length)}`;
        }
    }
    return normalized;
}

/**
 * Normalize a stored canonical (path or absolute URL) to an internal path like `/procedures/foo` or `/`.
 */
export function normalizeInternalCanonicalPath(canonical: string | undefined): string {
    if (!canonical) {
        return '/';
    }

    let pathPart = canonical.trim();
    if (pathPart.startsWith('http://') || pathPart.startsWith('https://')) {
        try {
            pathPart = new URL(pathPart).pathname;
        } catch {
            return '/';
        }
    }

    const withoutLocale = stripLocalePrefix(pathPart);
    return applyLegacyToInternal(withoutLocale);
}

function applyPlPathnames(internalPath: string): string {
    for (const [internalSeg, plSeg] of PL_SEGMENT_BY_INTERNAL) {
        if (internalPath === internalSeg || internalPath.startsWith(`${internalSeg}/`)) {
            return plSeg + internalPath.slice(internalSeg.length);
        }
    }
    return internalPath;
}

/**
 * True when internal path is `/procedures/:slug/:location` (intersection page — only under /zabiegi/.../...).
 */
function isProcedureLocationPath(internalPath: string): boolean {
    const parts = internalPath.split('/').filter(Boolean);
    return parts.length >= 3 && parts[0] === 'procedures';
}

/**
 * Public path segments only (no leading locale), e.g. `/zabiegi/a/b` or `/procedures/a`.
 */
export function toPublicPathForLocale(internalPath: string, locale: string): string {
    const normalized =
        internalPath === '' || internalPath === '/'
            ? '/'
            : internalPath.startsWith('/')
              ? internalPath
              : `/${internalPath}`;

    if (normalized === '/') {
        return '/';
    }

    if (isProcedureLocationPath(normalized)) {
        const rest = normalized.replace(/^\/procedures\/?/, '');
        return `/zabiegi/${rest}`;
    }

    return locale === 'pl' ? applyPlPathnames(normalized) : normalized;
}

/**
 * Full path with locale prefix: `/pl/zabiegi/...`, `/en/procedures/...`, etc.
 */
export function toLocalePrefixedPath(internalPath: string, locale: string): string {
    const normalized =
        internalPath === '' || internalPath === '/'
            ? '/'
            : internalPath.startsWith('/')
              ? internalPath
              : `/${internalPath}`;

    if (normalized === '/') {
        return `/${locale}`;
    }

    const publicPath = toPublicPathForLocale(normalized, locale);
    return `/${locale}${publicPath}`;
}

/** Absolute URL for a locale, matching page `alternates` / hreflang. */
export function buildLocalizedAbsoluteUrl(internalPath: string, locale: string): string {
    return buildCanonicalUrl(toLocalePrefixedPath(internalPath, locale), locale);
}

export function buildHreflangLanguageUrls(internalPath: string): {
    hreflang: Record<string, string>;
    xDefault: string;
} {
    const hreflang: Record<string, string> = {};
    for (const lang of SUPPORTED_LANGUAGES) {
        const code = LOCALE_MAP[lang]?.hreflang ?? lang;
        hreflang[code] = buildLocalizedAbsoluteUrl(internalPath, lang);
    }
    const xDefault = `${X_DEFAULT_SITE_URL}${toLocalePrefixedPath(internalPath, 'en')}`;
    return { hreflang, xDefault };
}

/** XML lines for urlset hreflang + x-default (Google multilingual sitemap). */
export function buildSitemapHreflangXml(internalPath: string): string {
    const lines: string[] = [];
    const { hreflang, xDefault } = buildHreflangLanguageUrls(internalPath);
    for (const [code, href] of Object.entries(hreflang)) {
        lines.push(`    <xhtml:link rel="alternate" hreflang="${code}" href="${href}" />`);
    }
    lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${xDefault}" />`);
    return lines.join('\n');
}

/** Schema.org @id / url: same origin as the page for the given locale. */
export function originForLocale(locale: string): string {
    return getSiteUrlForLocale(locale);
}
