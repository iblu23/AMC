import { NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success } from '@/db/drizzle';
import { loadContentSeoConfig } from '@/lib/contentSeoConfig.server';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/content-freshness';

export interface FreshnessRow {
    entityType: 'procedure' | 'news' | 'page_override';
    entityId: number | string;
    label: string;
    path: string;
    updatedAt: string;
    daysSinceUpdate: number;
    stale: boolean;
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const config = await loadContentSeoConfig();
    const thresholdDays = config.freshnessThresholdDays;
    const cutoff = new Date(Date.now() - thresholdDays * 86_400_000);

    const rows: FreshnessRow[] = [];

    try {
        const procRows = await db.execute<{
            id: number;
            slug: string;
            name: string;
            updated_at: string;
        }>(sql.raw('SELECT id, slug, name, updated_at FROM procedures ORDER BY updated_at ASC LIMIT 200'));
        const procData = ((procRows as unknown as { rows?: { id: number; slug: string; name: string; updated_at: string }[] }).rows ?? (procRows as unknown as { id: number; slug: string; name: string; updated_at: string }[]));
        for (const r of procData) {
            const dt = new Date(r.updated_at);
            const days = Math.floor((Date.now() - dt.getTime()) / 86_400_000);
            rows.push({
                entityType: 'procedure',
                entityId: r.id,
                label: r.name,
                path: `/zabiegi/${r.slug}`,
                updatedAt: dt.toISOString(),
                daysSinceUpdate: days,
                stale: dt < cutoff,
            });
        }
    } catch (e) {
        log.warn('content-freshness: failed to query procedures', { error: e });
    }

    try {
        const newsRows = await db.execute<{
            id: number;
            slug: string;
            title: string;
            updated_at: string;
        }>(sql.raw('SELECT id, slug, title, updated_at FROM news ORDER BY updated_at ASC LIMIT 200'));
        const newsData = ((newsRows as unknown as { rows?: { id: number; slug: string; title: string; updated_at: string }[] }).rows ?? (newsRows as unknown as { id: number; slug: string; title: string; updated_at: string }[]));
        for (const r of newsData) {
            const dt = new Date(r.updated_at);
            const days = Math.floor((Date.now() - dt.getTime()) / 86_400_000);
            rows.push({
                entityType: 'news',
                entityId: r.id,
                label: r.title,
                path: `/aktualnosci/${r.slug}`,
                updatedAt: dt.toISOString(),
                daysSinceUpdate: days,
                stale: dt < cutoff,
            });
        }
    } catch (e) {
        log.warn('content-freshness: failed to query news', { error: e });
    }

    try {
        const pageRows = await db.execute<{
            page_key: string;
            locale: string;
            updated_at: string;
        }>(sql.raw('SELECT page_key, locale, updated_at FROM page_seo_overrides ORDER BY updated_at ASC'));
        const pageData = ((pageRows as unknown as { rows?: { page_key: string; locale: string; updated_at: string }[] }).rows ?? (pageRows as unknown as { page_key: string; locale: string; updated_at: string }[]));
        for (const r of pageData) {
            const dt = new Date(r.updated_at);
            const days = Math.floor((Date.now() - dt.getTime()) / 86_400_000);
            rows.push({
                entityType: 'page_override',
                entityId: `${r.page_key}:${r.locale}`,
                label: `${r.page_key} (${r.locale})`,
                path: `/${r.page_key}`,
                updatedAt: dt.toISOString(),
                daysSinceUpdate: days,
                stale: dt < cutoff,
            });
        }
    } catch (e) {
        log.warn('content-freshness: failed to query page_seo_overrides', { error: e });
    }

    rows.sort((a, b) => b.daysSinceUpdate - a.daysSinceUpdate);
    const staleCount = rows.filter((r) => r.stale).length;

    return success({
        rows,
        staleCount,
        thresholdDays,
        fetchedAt: new Date().toISOString(),
    });
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
