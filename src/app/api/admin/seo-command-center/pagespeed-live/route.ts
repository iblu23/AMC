import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/pagespeed-live';
const PSI_API = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const url = request.nextUrl.searchParams.get('url');
    const strategy = request.nextUrl.searchParams.get('strategy') || 'mobile';

    if (!url) {
        return error('Missing required "url" parameter', 400);
    }

    const apiKey = process.env.GOOGLE_PSI_API_KEY || '';

    try {
        const params = new URLSearchParams({
            url,
            strategy,
            category: 'performance',
            ...(apiKey ? { key: apiKey } : {}),
        });

        const psiResponse = await fetch(`${PSI_API}?${params}`, {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(60_000),
        });

        if (!psiResponse.ok) {
            const text = await psiResponse.text();
            log.warn('PSI API error', { status: psiResponse.status, body: text.slice(0, 500) });
            return error(`PageSpeed Insights API returned ${psiResponse.status}`, 502);
        }

        const data = await psiResponse.json();
        const lhr = data?.lighthouseResult;

        if (!lhr) {
            return error('No Lighthouse result in PSI response', 502);
        }

        const audits = (lhr.audits || {}) as Record<string, Record<string, unknown>>;
        const performanceScore = Math.round((lhr.categories?.performance?.score ?? 0) * 100);

        const result = {
            url,
            strategy,
            performanceScore,
            lcpMs: audits['largest-contentful-paint']?.numericValue ?? null,
            fcpMs: audits['first-contentful-paint']?.numericValue ?? null,
            clsValue: audits['cumulative-layout-shift']?.numericValue ?? null,
            tbtMs: audits['total-blocking-time']?.numericValue ?? null,
            siMs: audits['speed-index']?.numericValue ?? null,
            audits: Object.entries(audits)
                .filter(([, v]) => v?.score !== undefined && v?.score !== null)
                .slice(0, 20)
                .map(([id, v]) => ({
                    id,
                    title: v.title ?? id,
                    score: typeof v.score === 'number' ? Math.round(v.score * 100) : null,
                    displayValue: v.displayValue ?? undefined,
                })),
            fetchedAt: new Date().toISOString(),
        };

        return success(result);
    } catch (e) {
        log.error('Failed to fetch PageSpeed Insights', { route: ROUTE, url, error: e });
        return error('Failed to fetch PageSpeed Insights', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
