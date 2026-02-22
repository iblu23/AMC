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
        ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li', 'span'],
        ALLOWED_ATTR: ['href', 'target', 'rel', 'class'],
        ALLOW_DATA_ATTR: false,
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
