import 'server-only';

export interface ValidationIssue {
    severity: 'error' | 'warning';
    code: string;
    message: string;
    detail?: string;
}

export interface SitemapValidationResult {
    valid: boolean;
    urlCount: number;
    byteSize: number;
    issues: ValidationIssue[];
}

const MAX_URLS = 50_000;
const MAX_BYTES = 50 * 1024 * 1024; // 50 MB
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/;

export function validateSitemapXml(xml: string): SitemapValidationResult {
    const issues: ValidationIssue[] = [];
    const byteSize = new TextEncoder().encode(xml).length;

    // 1. Well-formed XML check
    const trimmed = xml.trim();
    if (!trimmed.startsWith('<?xml') && !trimmed.startsWith('<urlset') && !trimmed.startsWith('<sitemapindex')) {
        issues.push({
            severity: 'error',
            code: 'INVALID_XML_START',
            message: 'XML does not start with <?xml, <urlset, or <sitemapindex',
        });
    }

    // Check balanced tags (lightweight)
    const urlsetOpen = (trimmed.match(/<urlset[\s>]/g) || []).length;
    const urlsetClose = (trimmed.match(/<\/urlset>/g) || []).length;
    if (urlsetOpen > 0 && urlsetOpen !== urlsetClose) {
        issues.push({
            severity: 'error',
            code: 'UNBALANCED_URLSET',
            message: `Unbalanced <urlset> tags: ${urlsetOpen} open, ${urlsetClose} close`,
        });
    }

    const sitemapIndexOpen = (trimmed.match(/<sitemapindex[\s>]/g) || []).length;
    const sitemapIndexClose = (trimmed.match(/<\/sitemapindex>/g) || []).length;
    if (sitemapIndexOpen > 0 && sitemapIndexOpen !== sitemapIndexClose) {
        issues.push({
            severity: 'error',
            code: 'UNBALANCED_SITEMAPINDEX',
            message: `Unbalanced <sitemapindex> tags: ${sitemapIndexOpen} open, ${sitemapIndexClose} close`,
        });
    }

    // 2. Extract <loc> entries
    const locRegex = /<loc>([^<]*)<\/loc>/g;
    const locs: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = locRegex.exec(xml)) !== null) {
        locs.push(match[1].trim());
    }
    const urlCount = locs.length;

    // 3. URL count limit
    if (urlCount > MAX_URLS) {
        issues.push({
            severity: 'error',
            code: 'TOO_MANY_URLS',
            message: `Sitemap contains ${urlCount.toLocaleString()} URLs (max ${MAX_URLS.toLocaleString()})`,
        });
    }

    // 4. File size limit
    if (byteSize > MAX_BYTES) {
        issues.push({
            severity: 'error',
            code: 'FILE_TOO_LARGE',
            message: `Sitemap is ${(byteSize / (1024 * 1024)).toFixed(1)} MB (max 50 MB)`,
        });
    }

    // 5. HTTPS-only check
    const httpUrls = locs.filter((loc) => loc.startsWith('http://'));
    if (httpUrls.length > 0) {
        issues.push({
            severity: 'error',
            code: 'HTTP_URLS',
            message: `${httpUrls.length} URL(s) use http:// instead of https://`,
            detail: httpUrls.slice(0, 5).join(', ') + (httpUrls.length > 5 ? ` ...+${httpUrls.length - 5} more` : ''),
        });
    }

    // 6. Duplicate <loc> entries
    const seen = new Set<string>();
    const dupes: string[] = [];
    for (const loc of locs) {
        if (seen.has(loc)) {
            dupes.push(loc);
        }
        seen.add(loc);
    }
    if (dupes.length > 0) {
        issues.push({
            severity: 'warning',
            code: 'DUPLICATE_LOCS',
            message: `${dupes.length} duplicate <loc> entries`,
            detail: [...new Set(dupes)].slice(0, 5).join(', '),
        });
    }

    // 7. <lastmod> format check
    const lastmodRegex = /<lastmod>([^<]*)<\/lastmod>/g;
    const badLastmods: string[] = [];
    let lmMatch: RegExpExecArray | null;
    while ((lmMatch = lastmodRegex.exec(xml)) !== null) {
        const val = lmMatch[1].trim();
        if (val && !ISO_DATE_REGEX.test(val)) {
            badLastmods.push(val);
        }
    }
    if (badLastmods.length > 0) {
        issues.push({
            severity: 'warning',
            code: 'INVALID_LASTMOD',
            message: `${badLastmods.length} <lastmod> value(s) are not valid ISO 8601 / W3C Datetime`,
            detail: badLastmods.slice(0, 3).join(', '),
        });
    }

    // 8. Empty <loc>
    const emptyLocs = locs.filter((loc) => !loc);
    if (emptyLocs.length > 0) {
        issues.push({
            severity: 'error',
            code: 'EMPTY_LOC',
            message: `${emptyLocs.length} empty <loc> tag(s) found`,
        });
    }

    const hasErrors = issues.some((i) => i.severity === 'error');

    return {
        valid: !hasErrors,
        urlCount,
        byteSize,
        issues,
    };
}
