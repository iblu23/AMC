export interface NewsArticlePublic {
    id: number;
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    image_url?: string;
    image_alt?: string;
    author_id?: number;
    author_name?: string;
    is_published: boolean;
    published_at?: string;
    created_at: string;
    updated_at: string;
}

export function normalizeImageUrl(url: string | undefined): string | undefined {
    if (!url) return undefined;
    const trimmed = url.trim();
    if (!trimmed) return undefined;

    if (trimmed.startsWith('//')) {
        return trimmed;
    }

    if (/^[a-z][a-z\d+\-.]*:/i.test(trimmed)) {
        return trimmed;
    }

    if (trimmed.startsWith('./')) {
        return `/${trimmed.slice(2)}`;
    }

    if (trimmed.startsWith('../')) {
        return `/${trimmed.replace(/^(\.\.\/)+/, '')}`;
    }

    if (trimmed.startsWith('/')) {
        return trimmed;
    }

    return `/${trimmed}`;
}

export function normalizeContentImageSources(content: string): string {
    if (!content) return content;

    if (typeof window === 'undefined') {
        return content.replace(
            /(<img\b[^>]*\bsrc=["'])([^"']+)(["'])/gi,
            (match, prefix: string, src: string, suffix: string) => {
                const normalizedSrc = normalizeImageUrl(src);
                if (!normalizedSrc) {
                    return match;
                }

                return `${prefix}${normalizedSrc}${suffix}`;
            }
        );
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(content, 'text/html');

    doc.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
        const currentSrc = img.getAttribute('src') || '';
        const normalizedSrc = normalizeImageUrl(currentSrc);
        if (normalizedSrc) {
            img.setAttribute('src', normalizedSrc);
        }

        if (!img.getAttribute('loading')) {
            img.setAttribute('loading', 'lazy');
        }
        if (!img.getAttribute('decoding')) {
            img.setAttribute('decoding', 'async');
        }

        const hasWidth = img.hasAttribute('width');
        const hasHeight = img.hasAttribute('height');
        if (!hasWidth || !hasHeight) {
            if (img.closest('.news-gallery-item')) {
                img.setAttribute('width', '1200');
                img.setAttribute('height', '1200');
            } else if (img.closest('figure.article-figure') || img.closest('figure')) {
                img.setAttribute('width', '1600');
                img.setAttribute('height', '900');
            }
        }
    });

    doc.querySelectorAll<HTMLIFrameElement>('iframe').forEach((iframe, index) => {
        if (!iframe.getAttribute('loading')) {
            iframe.setAttribute('loading', 'lazy');
        }
        if (!iframe.getAttribute('width')) {
            iframe.setAttribute('width', '560');
        }
        if (!iframe.getAttribute('height')) {
            iframe.setAttribute('height', '315');
        }
        if (!iframe.getAttribute('title')) {
            iframe.setAttribute('title', `Embedded content ${index + 1}`);
        }
    });

    return doc.body.innerHTML;
}
