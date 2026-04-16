const EXTERNAL_MEDIA_HOST_PATTERNS = [/\.r2\.dev$/i, /\.r2\.cloudflarestorage\.com$/i];
const BLOCKED_MEDIA_SCHEME_PATTERN = /^(?:javascript|data|vbscript|blob|file):/i;

function isExternalMediaHost(hostname: string): boolean {
    return EXTERNAL_MEDIA_HOST_PATTERNS.some((pattern) => pattern.test(hostname));
}

export function resolveMediaUrl(url: string): string {
    const normalized = url.trim();
    if (!normalized) return '';

    // Reject dangerous URI schemes instead of passing them into image components.
    if (BLOCKED_MEDIA_SCHEME_PATTERN.test(normalized)) {
        return '';
    }

    const normalizedSlashes = normalized.replace(/\\+/g, '/');

    if (normalizedSlashes.startsWith('/media-proxy')) {
        // Unwrap /media-proxy?src=... back to the original URL when the
        // proxied host is already in next.config.ts remotePatterns.
        try {
            const proxyUrl = new URL(normalizedSlashes, 'http://localhost');
            const proxiedSource = proxyUrl.searchParams.get('src');
            if (proxiedSource) {
                const innerUrl = new URL(decodeURIComponent(proxiedSource));
                if (isExternalMediaHost(innerUrl.hostname)) {
                    return innerUrl.toString();
                }
            }
        } catch {
            // keep as-is if parsing fails
        }
        return normalizedSlashes;
    }

    if (/^https?:\/\//i.test(normalizedSlashes)) {
        try {
            const parsed = new URL(normalizedSlashes);
            if (isExternalMediaHost(parsed.hostname)) {
                // R2 URLs are in next.config.ts remotePatterns so Next.js Image
                // can optimise them directly.  Wrapping them in /media-proxy
                // creates a double-proxy chain (/_next/image → /media-proxy → R2)
                // that fails on Vercel, triggering the fallback logo.
                return parsed.toString();
            }
        } catch {
            return normalizedSlashes;
        }

        return normalizedSlashes;
    }

    // Normalize stored relative paths like "uploads/...", "./uploads/..." or "../uploads/...".
    const cleanedRelative = normalizedSlashes.replace(/^(?:\.\/|\.\.\/)+/, '').replace(/^\/+/, '');
    if (!cleanedRelative) {
        return '';
    }

    return `/${cleanedRelative}`;
}

/**
 * Safely normalize a media URL for use as an element `src` attribute.
 *
 * Browsers accept raw Unicode / spaces in URLs and will percent-encode them in
 * most contexts, but this is inconsistent across:
 *   - SSR-rendered HTML attributes (server serializes the raw bytes)
 *   - Partially pre-encoded URLs (`%20` mixed with raw spaces → double encoding)
 *   - Static file servers that reject parens, commas, or non-ASCII paths
 *
 * Routing through the WHATWG URL parser produces a single canonical,
 * percent-encoded form and leaves already-encoded sequences untouched.
 *
 * Preserves relative-vs-absolute shape: a relative input returns a relative
 * output so SSR doesn't leak the server origin.
 */
export function safeMediaSrc(url: string | null | undefined): string {
    if (!url) return '';
    const resolved = resolveMediaUrl(url);
    if (!resolved) return '';

    const base =
        typeof window !== 'undefined' && window.location?.origin
            ? window.location.origin
            : 'http://localhost';

    try {
        const parsed = new URL(resolved, base);
        if (/^https?:\/\//i.test(resolved)) {
            return parsed.toString();
        }
        return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
        // Fallback: best-effort encoding of path segments only.
        const [path, query = ''] = resolved.split('?');
        const encodedPath = path
            .split('/')
            .map((segment) => {
                try {
                    return encodeURIComponent(decodeURIComponent(segment));
                } catch {
                    return encodeURIComponent(segment);
                }
            })
            .join('/');
        return query ? `${encodedPath}?${query}` : encodedPath;
    }
}
