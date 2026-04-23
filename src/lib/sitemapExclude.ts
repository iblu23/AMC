import 'server-only';

/**
 * Lightweight URL exclusion matcher for sitemap generation.
 *
 * Supports two pattern formats:
 *  - Glob patterns: `*`, `**`, `?` wildcards (default)
 *  - Regex patterns: prefix with `/regex:/` e.g. `/regex:^/admin/.*$/`
 */

function globToRegex(glob: string): RegExp {
    let regex = '';
    let i = 0;
    while (i < glob.length) {
        const c = glob[i];
        if (c === '*') {
            if (glob[i + 1] === '*') {
                regex += '.*';
                i += 2;
                if (glob[i] === '/') {
                    i++;
                }
                continue;
            }
            regex += '[^/]*';
        } else if (c === '?') {
            regex += '[^/]';
        } else if (c === '.' || c === '(' || c === ')' || c === '[' || c === ']' || c === '{' || c === '}' || c === '+' || c === '^' || c === '$' || c === '|' || c === '\\') {
            regex += '\\' + c;
        } else {
            regex += c;
        }
        i++;
    }
    return new RegExp(`^${regex}$`, 'i');
}

function parsePattern(raw: string): RegExp | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('/regex:')) {
        const regexBody = trimmed.slice('/regex:'.length).trim();
        if (!regexBody) return null;
        try {
            return new RegExp(regexBody, 'i');
        } catch {
            return null;
        }
    }

    return globToRegex(trimmed);
}

export function matchesExcludePattern(url: string, patterns: string[]): boolean {
    if (patterns.length === 0) return false;

    for (const pattern of patterns) {
        const regex = parsePattern(pattern);
        if (regex && regex.test(url)) {
            return true;
        }
    }
    return false;
}

export function filterExcludedUrls(
    urls: string[],
    patterns: string[]
): { included: string[]; excluded: string[] } {
    if (patterns.length === 0) {
        return { included: urls, excluded: [] };
    }

    const included: string[] = [];
    const excluded: string[] = [];

    const compiled = patterns
        .map(parsePattern)
        .filter((r): r is RegExp => r !== null);

    if (compiled.length === 0) {
        return { included: urls, excluded: [] };
    }

    for (const url of urls) {
        if (compiled.some((regex) => regex.test(url))) {
            excluded.push(url);
        } else {
            included.push(url);
        }
    }

    return { included, excluded };
}

/**
 * Extract all <loc> URLs from a sitemap XML string.
 */
export function extractLocsFromXml(xml: string): string[] {
    const locs: string[] = [];
    const regex = /<loc>([^<]+)<\/loc>/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(xml)) !== null) {
        const url = match[1].trim();
        if (url) locs.push(url);
    }
    return locs;
}
