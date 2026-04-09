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
        return normalizedSlashes;
    }

    if (/^https?:\/\//i.test(normalizedSlashes)) {
        try {
            const parsed = new URL(normalizedSlashes);
            if (isExternalMediaHost(parsed.hostname)) {
                return `/media-proxy?src=${encodeURIComponent(parsed.toString())}`;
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
