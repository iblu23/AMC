/**
 * SEO Command Center v3 - Page Hierarchy API
 *
 * Returns the complete CMS page hierarchy for the page selection engine.
 * Includes SEO override status from Command Center (single source of truth).
 *
 * @route GET /api/admin/seo-command-center-v3/pages/hierarchy
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { procedures, staff, news, locations, pageSeoOverrides } from '@/db/schema';
import { eq, desc, and } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/pages/hierarchy';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const locale = searchParams.get('locale') || 'pl';

    try {
        // Fetch dynamic entities
        const [proceduresData, staffData, newsData, locationsData, seoOverrides] = await Promise.all([
            db.query.procedures.findMany({
                columns: { id: true, slug: true, name: true, category: true },
                where: eq(procedures.isActive, 1),
                orderBy: [desc(procedures.isFeatured), procedures.orderIndex],
            }),
            db.query.staff.findMany({
                columns: { id: true, slug: true, name: true },
                where: eq(staff.isActive, 1),
                orderBy: [staff.orderIndex],
            }),
            db.query.news.findMany({
                columns: { id: true, slug: true, title: true },
                where: eq(news.isPublished, 1),
                orderBy: [desc(news.publishedAt)],
            }),
            db.query.locations.findMany({
                columns: { id: true, slug: true, name: true },
                orderBy: [desc(locations.isPrimary)],
            }),
            // Fetch all Command Center SEO overrides for this locale
            db.select({ pageKey: pageSeoOverrides.pageKey })
                .from(pageSeoOverrides)
                .where(eq(pageSeoOverrides.locale, locale)),
        ]);

        // Build set of page keys that have Command Center overrides
        const overrideKeys = new Set(seoOverrides.map((o) => o.pageKey));

        // Map to page references with override status
        const hierarchy = {
            pages: [],
            procedures: proceduresData.map((p) => ({
                key: `procedure:${p.slug}`,
                type: 'procedure',
                label: p.name,
                path: `/${locale === 'pl' ? 'zabiegi' : 'procedures'}/${p.slug}`,
                hasDynamicRoutes: false,
                entityId: p.id,
                entityType: 'procedure',
                category: p.category,
                // Command Center single source of truth
                hasCommandCenterOverride: overrideKeys.has(`procedure:${p.slug}`),
                isCommandCenterManaged: true, // Procedures are managed via Command Center
            })),
            staff: staffData.map((s) => ({
                key: `staff:${s.slug}`,
                type: 'staff',
                label: s.name,
                path: `/${locale === 'pl' ? 'zespol' : 'team'}/${s.slug}`,
                hasDynamicRoutes: false,
                entityId: s.id,
                entityType: 'staff',
                hasCommandCenterOverride: overrideKeys.has(`staff:${s.slug}`),
                isCommandCenterManaged: true,
            })),
            news: newsData.map((n) => ({
                key: `news:${n.slug}`,
                type: 'news',
                label: n.title,
                path: `/${locale === 'pl' ? 'aktualnosci' : 'news'}/${n.slug}`,
                hasDynamicRoutes: false,
                entityId: n.id,
                entityType: 'news',
                hasCommandCenterOverride: overrideKeys.has(`news:${n.slug}`),
                isCommandCenterManaged: true,
            })),
            locations: locationsData.map((l) => ({
                key: `location:${l.slug}`,
                type: 'location',
                label: l.name,
                path: `/locations/${l.slug}`,
                hasDynamicRoutes: false,
                entityId: l.id,
                entityType: 'location',
                hasCommandCenterOverride: overrideKeys.has(`location:${l.slug}`),
                isCommandCenterManaged: true,
            })),
            countryMarkets: [],
            // Summary stats
            summary: {
                totalEntities: proceduresData.length + staffData.length + newsData.length + locationsData.length,
                withOverrides: seoOverrides.length,
                proceduresWithOverrides: proceduresData.filter((p) => overrideKeys.has(`procedure:${p.slug}`)).length,
            },
        };

        return success(hierarchy);
    } catch (e) {
        log.error('Failed to fetch page hierarchy', { route: ROUTE, error: e });
        return error('Failed to fetch page hierarchy', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
