let DOMPurify: any = null;

const getDOMPurify = async () => {
    if (typeof window === 'undefined') {
        return null;
    }
    if (!DOMPurify) {
        const domPurifyModule = await import('dompurify');
        DOMPurify = domPurifyModule.default;
    }
    return DOMPurify;
};

export const sanitizeHtml = async (dirty: string): Promise<string> => {
    const purify = await getDOMPurify();
    if (!purify) return dirty;
    return purify.sanitize(dirty, {
        ALLOWED_TAGS: [
            'b',
            'i',
            'em',
            'strong',
            'a',
            'img',
            'figure',
            'figcaption',
            'picture',
            'source',
            'p',
            'br',
            'ul',
            'ol',
            'li',
            'span',
            'blockquote',
            'q',
            'cite',
            'h1',
            'h2',
            'h3',
            'h4',
            'h5',
            'h6',
            'section',
            'article',
            'div',
            'hr',
            'iframe',
            'table',
            'thead',
            'tbody',
            'tr',
            'th',
            'td',
            'mark',
        ],
        ALLOWED_ATTR: [
            'href',
            'target',
            'rel',
            'class',
            'id',
            'data-type',
            'data-question',
            'data-options',
            'data-url',
            'data-index',
            'src',
            'alt',
            'title',
            'loading',
            'decoding',
            'width',
            'height',
            'srcset',
            'sizes',
            'type',
            'media',
            'frameborder',
            'allowfullscreen',
            'allow',
            'sandbox',
        ],
        ALLOW_DATA_ATTR: true,
        ADD_TAGS: ['iframe'],
        ADD_ATTR: ['allowfullscreen', 'frameborder', 'sandbox'],
    });
};

export const sanitizeText = async (text: string): Promise<string> => {
    const purify = await getDOMPurify();
    if (!purify) return text;
    return purify.sanitize(text, { ALLOWED_TAGS: [] });
};

export const sanitizeUrl = async (url: string): Promise<string> => {
    const purify = await getDOMPurify();
    if (!purify) return url;
    const sanitized = purify.sanitize(url);

    if (sanitized.match(/^(javascript|data|vbscript):/i)) {
        return '';
    }

    return sanitized;
};
