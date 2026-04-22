/**
 * HTTP status audit utilities.
 * Crawls key site pages and groups by status code (3xx, 4xx, 5xx).
 * Detects 3xx chains and provides drill-down capability.
 */

export type StatusCodeCategory = '2xx' | '3xx' | '4xx' | '5xx' | 'unknown';

export interface HttpStatusRecord {
    url: string;
    statusCode: number;
    statusCategory: StatusCodeCategory;
    contentType?: string;
    redirectTarget?: string;
    lastChecked?: Date;
}

export interface HttpStatusAuditResult {
    summary: {
        pagesCrawled: number;
        distribution: Record<StatusCodeCategory, number>;
    };
    byCategory: Record<StatusCodeCategory, HttpStatusRecord[]>;
    redirectChains: Array<{
        startUrl: string;
        chain: Array<{ from: string; to: string; status: number }>;
        finalStatus: number;
    }>;
    healthyPages: number;
    issueCount: number;
}

/**
 * Categorize HTTP status code.
 */
export function categorizeStatusCode(code: number): StatusCodeCategory {
    if (code >= 200 && code < 300) return '2xx';
    if (code >= 300 && code < 400) return '3xx';
    if (code >= 400 && code < 500) return '4xx';
    if (code >= 500 && code < 600) return '5xx';
    return 'unknown';
}

/**
 * Generate mock HTTP status audit result for demonstration.
 * In production, this would use headless Chrome or similar crawler.
 */
export function buildHttpStatusAuditReport(): HttpStatusAuditResult {
    // Mock data for demonstration
    const mockRecords: HttpStatusRecord[] = [
        // 2xx - Healthy
        { url: 'https://advanced.com.pl/', statusCode: 200, statusCategory: '2xx' },
        {
            url: 'https://advanced.com.pl/procedures/facelift',
            statusCode: 200,
            statusCategory: '2xx',
        },
        {
            url: 'https://advanced.com.pl/procedures/rhinoplasty',
            statusCode: 200,
            statusCategory: '2xx',
        },
        { url: 'https://advanced.com.pl/pricing', statusCode: 200, statusCategory: '2xx' },
        { url: 'https://advanced.com.pl/about', statusCode: 200, statusCategory: '2xx' },

        // 3xx - Redirects
        {
            url: 'https://advanced.com.pl/old-procedures',
            statusCode: 301,
            statusCategory: '3xx',
            redirectTarget: '/procedures',
        },
        {
            url: 'https://advanced.com.pl/blog',
            statusCode: 301,
            statusCategory: '3xx',
            redirectTarget: '/resources',
        },

        // 4xx - Client errors
        { url: 'https://advanced.com.pl/nonexistent', statusCode: 404, statusCategory: '4xx' },
        { url: 'https://advanced.com.pl/admin', statusCode: 403, statusCategory: '4xx' },
        { url: 'https://advanced.com.pl/api/secret', statusCode: 401, statusCategory: '4xx' },

        // 5xx - Server errors
        { url: 'https://advanced.com.pl/broken', statusCode: 500, statusCategory: '5xx' },
    ];

    const byCategory: Record<StatusCodeCategory, HttpStatusRecord[]> = {
        '2xx': [],
        '3xx': [],
        '4xx': [],
        '5xx': [],
        unknown: [],
    };

    mockRecords.forEach((record) => {
        byCategory[record.statusCategory].push(record);
    });

    const redirectChains = [
        {
            startUrl: 'https://advanced.com.pl/old-procedures',
            chain: [{ from: '/old-procedures', to: '/procedures', status: 301 }],
            finalStatus: 200,
        },
    ];

    const issueCount = byCategory['4xx'].length + byCategory['5xx'].length;
    const healthyPages = byCategory['2xx'].length;

    return {
        summary: {
            pagesCrawled: mockRecords.length,
            distribution: {
                '2xx': byCategory['2xx'].length,
                '3xx': byCategory['3xx'].length,
                '4xx': byCategory['4xx'].length,
                '5xx': byCategory['5xx'].length,
                unknown: byCategory.unknown.length,
            },
        },
        byCategory,
        redirectChains,
        healthyPages,
        issueCount,
    };
}

/**
 * Analyze status code trends and generate recommendations.
 */
export function generateStatusCodeRecommendations(
    result: HttpStatusAuditResult
): Array<{ severity: 'critical' | 'warning' | 'info'; message: string }> {
    const recommendations: Array<{ severity: 'critical' | 'warning' | 'info'; message: string }> =
        [];

    if (result.summary.distribution['5xx'] > 0) {
        recommendations.push({
            severity: 'critical',
            message: `${result.summary.distribution['5xx']} server error(s) detected. Check server logs.`,
        });
    }

    if (result.summary.distribution['4xx'] > 5) {
        recommendations.push({
            severity: 'warning',
            message: `${result.summary.distribution['4xx']} client errors detected. Review URLs and fix broken links.`,
        });
    }

    if (result.redirectChains.some((c) => c.chain.length > 2)) {
        recommendations.push({
            severity: 'warning',
            message:
                'Redirect chains longer than 2 hops detected. Update internal links to point directly to final URL.',
        });
    }

    if (result.healthyPages > 0) {
        recommendations.push({
            severity: 'info',
            message: `${result.healthyPages} page(s) returning 200 OK.`,
        });
    }

    return recommendations;
}
