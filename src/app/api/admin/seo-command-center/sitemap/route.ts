import { NextRequest } from 'next/server';

import { requireAdminRole, requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { sql } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { normalizeSitemapConfig } from '@/lib/globalSeoConfig';
import { loadSitemapConfig, saveSitemapConfig } from '@/lib/globalSeoConfig.server';
import { countImageSitemapEntries, countRecentNewsForNewsSitemap, countVideoSitemapEntries } from '@/app/sitemap-shared';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/sitemap';

/**
 * Returns a summary of what each sitemap segment contains right now. Counts
 * are read live so admins see exactly what's indexable.
 */
async function getSegmentCounts(): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    try {
        const proc = await db.execute<{ count: string }>(
            sql`SELECT COUNT(*)::text AS count FROM procedures WHERE is_active = 1`
        );
        counts.procedures = Number((proc as unknown as { rows?: { count: string }[] }).rows?.[0]?.count ?? 0);
    } catch {
        counts.procedures = 0;
    }
    try {
        const staff = await db.execute<{ count: string }>(
            sql`SELECT COUNT(*)::text AS count FROM staff WHERE is_active = 1`
        );
        counts.staff = Number((staff as unknown as { rows?: { count: string }[] }).rows?.[0]?.count ?? 0);
    } catch {
        counts.staff = 0;
    }
    try {
        const news = await db.execute<{ count: string }>(
            sql`SELECT COUNT(*)::text AS count FROM news WHERE is_published = 1`
        );
        counts.news = Number((news as unknown as { rows?: { count: string }[] }).rows?.[0]?.count ?? 0);
    } catch {
        counts.news = 0;
    }
    try {
        const patients = await db.execute<{ count: string }>(
            sql`SELECT COUNT(*)::text AS count FROM patient_content WHERE is_published = 1`
        );
        counts.patients = Number(
            (patients as unknown as { rows?: { count: string }[] }).rows?.[0]?.count ?? 0
        );
    } catch {
        counts.patients = 0;
    }
    try {
        const locs = await db.execute<{ count: string }>(
            sql`SELECT COUNT(*)::text AS count FROM content_locations WHERE is_published = 1`
        );
        counts.contentLocations = Number(
            (locs as unknown as { rows?: { count: string }[] }).rows?.[0]?.count ?? 0
        );
    } catch {
        counts.contentLocations = 0;
    }
    try {
        counts['image-sitemap'] = await countImageSitemapEntries();
    } catch {
        counts['image-sitemap'] = 0;
    }
    try {
        counts['news-sitemap'] = await countRecentNewsForNewsSitemap();
    } catch {
        counts['news-sitemap'] = 0;
    }
    try {
        counts['video-sitemap'] = await countVideoSitemapEntries();
    } catch {
        counts['video-sitemap'] = 0;
    }
    return counts;
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const [config, counts] = await Promise.all([loadSitemapConfig(), getSegmentCounts()]);
        return success({
            config,
            counts,
            total: Object.values(counts).reduce((acc, n) => acc + n, 0),
        });
    } catch (e) {
        log.error('Failed to load sitemap summary', { route: ROUTE, error: e });
        return error('Failed to load sitemap summary', 500);
    }
}

async function PUTHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return error('Invalid JSON body', 400);
    }

    const candidate =
        body && typeof body === 'object' && !Array.isArray(body)
            ? ((body as Record<string, unknown>).config ?? body)
            : body;

    const normalized = normalizeSitemapConfig(candidate);

    try {
        const saved = await saveSitemapConfig(normalized);
        log.info('Sitemap config saved', {
            route: ROUTE,
            adminId: auth.user.id,
            adminEmail: auth.user.email,
        });
        return success({ config: saved });
    } catch (e) {
        log.error('Failed to save sitemap config', { route: ROUTE, error: e });
        return error('Failed to save sitemap config', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
