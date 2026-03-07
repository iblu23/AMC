const ALLOWED_TAGS = new Set([
    'p',
    'br',
    'ul',
    'ol',
    'li',
    'strong',
    'em',
    'b',
    'i',
    'h2',
    'h3',
    'h4',
    'blockquote',
    'a',
]);
const STRIP_BLOCK_TAGS = [
    'script',
    'style',
    'iframe',
    'object',
    'embed',
    'form',
    'svg',
    'math',
    'meta',
    'link',
    'base',
];
const TAG_PATTERN = /<\s*(\/)?\s*([a-zA-Z0-9:-]+)([^>]*)>/g;
const ATTRIBUTE_PATTERN =
    /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`=<>]+)))?/g;
const SCRIPT_PROTOCOL = ['java', 'script:'].join('');

export function escapeHtml(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function stripDangerousBlocks(input: string): string {
    return STRIP_BLOCK_TAGS.reduce((acc, tag) => {
        const paired = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi');
        const standalone = new RegExp(`<${tag}\\b[^>]*\\/?>(?:\\s*<\\/${tag}>)?`, 'gi');
        return acc.replace(paired, '').replace(standalone, '');
    }, input);
}

function getAttributeValue(attributes: string, name: string): string | null {
    const normalizedName = name.toLowerCase();

    for (const match of attributes.matchAll(ATTRIBUTE_PATTERN)) {
        const attributeName = match[1]?.toLowerCase();
        if (attributeName !== normalizedName) {
            continue;
        }

        return (match[2] ?? match[3] ?? match[4] ?? '').trim();
    }

    return null;
}

function stripControlCharacters(value: string): string {
    return Array.from(value)
        .filter((character) => {
            const code = character.charCodeAt(0);
            return code >= 32 && code !== 127;
        })
        .join('');
}

function sanitizeUrl(url: string | null): string | null {
    if (!url) {
        return null;
    }

    const trimmed = url.trim();
    if (!trimmed) {
        return null;
    }

    const compact = stripControlCharacters(trimmed).replace(/\s+/g, '').toLowerCase();
    if (
        compact.slice(0, SCRIPT_PROTOCOL.length) === SCRIPT_PROTOCOL ||
        compact.startsWith('data:') ||
        compact.startsWith('vbscript:')
    ) {
        return null;
    }

    if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
        return escapeHtml(trimmed);
    }

    try {
        const parsed = new URL(trimmed);
        if (
            parsed.protocol === 'http:' ||
            parsed.protocol === 'https:' ||
            parsed.protocol === 'mailto:' ||
            parsed.protocol === 'tel:'
        ) {
            return escapeHtml(trimmed);
        }
    } catch {
        return null;
    }

    return null;
}

export function sanitizeRichHtml(input: string): string {
    const normalizedInput = input.replaceAll('\u0000', '');
    const strippedInput = stripDangerousBlocks(normalizedInput)
        .replace(/<!--([\s\S]*?)-->/g, '')
        .replace(/<\?(.*?)\?>/g, '');

    return strippedInput.replace(
        TAG_PATTERN,
        (fullMatch, closingSlash, rawTagName, rawAttributes) => {
            const tagName = String(rawTagName || '').toLowerCase();
            if (!ALLOWED_TAGS.has(tagName)) {
                return '';
            }

            if (closingSlash) {
                return tagName === 'br' ? '' : `</${tagName}>`;
            }

            if (tagName === 'br') {
                return '<br />';
            }

            if (tagName === 'a') {
                const href = sanitizeUrl(getAttributeValue(rawAttributes, 'href'));
                if (!href) {
                    return '';
                }

                const title = getAttributeValue(rawAttributes, 'title');
                const target = getAttributeValue(rawAttributes, 'target');
                const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
                const targetAttribute = target === '_blank' ? ' target="_blank"' : '';
                const relAttribute =
                    target === '_blank' ? ' rel="noopener noreferrer nofollow"' : '';

                return `<a href="${href}"${titleAttribute}${targetAttribute}${relAttribute}>`;
            }

            return `<${tagName}>`;
        }
    );
}
