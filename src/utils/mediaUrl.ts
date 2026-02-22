const EXTERNAL_MEDIA_HOST_PATTERNS = [/\.r2\.dev$/i, /\.r2\.cloudflarestorage\.com$/i];

function isExternalMediaHost(hostname: string): boolean {
    return EXTERNAL_MEDIA_HOST_PATTERNS.some((pattern) => pattern.test(hostname));
}

export function resolveMediaUrl(url: string): string {
    if (!url) return '';

    if (url.startsWith('/')) return url;

    if (!url.startsWith('http')) {
        return `/${url}`;
    }

    try {
        const parsed = new URL(url);
        if (isExternalMediaHost(parsed.hostname)) {
            return `/media-proxy?src=${encodeURIComponent(parsed.toString())}`;
        }
    } catch {
        return url;
    }

    return url;
}
