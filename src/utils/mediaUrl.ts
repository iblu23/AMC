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
