import DOMPurify from 'isomorphic-dompurify';

export const sanitizeHtml = (dirty: string): string => {
    return DOMPurify.sanitize(dirty, {
        ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li', 'span'],
        ALLOWED_ATTR: ['href', 'target', 'rel', 'class'],
        ALLOW_DATA_ATTR: false,
    });
};

export const sanitizeText = (text: string): string => {
    return DOMPurify.sanitize(text, { ALLOWED_TAGS: [] });
};

export const sanitizeUrl = (url: string): string => {
    const sanitized = DOMPurify.sanitize(url);

    if (sanitized.match(/^(javascript|data|vbscript):/i)) {
        return '';
    }

    return sanitized;
};
