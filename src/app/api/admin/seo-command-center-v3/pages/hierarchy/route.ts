/**
 * SEO Command Center v3 - Page Hierarchy API
 * 
 * Returns the complete CMS page hierarchy for the page selection engine.
 * 
 * @route GET /api/admin/seo-command-center-v3/pages/hierarchy
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { procedures, staff, news, locations } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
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
        const [proceduresData, staffData, newsData, locationsData] = await Promise.all([
            db.query.procedures.findMany({
                columns: { id: true, slug: true, name: true },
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
        ]);

        // Map to page references
        const hierarchy = {
            pages: [],
            procedures: proceduresData.map((p) => ({
                key: `procedure:${p.id}`,
                type: 'procedure',
                label: p.name,
                path: `/${locale === 'pl' ? 'zabiegi' : 'procedures'}/${p.slug}`,
                hasDynamicRoutes: false,
                entityId: p.id,
                entityType: 'procedure',
            })),
            staff: staffData.map((s) => ({
                key: `staff:${s.id}`,
                type: 'staff',
                label: s.name,
                path: `/${locale === 'pl' ? 'zespol' : 'team'}/${s.slug}`,
                hasDynamicRoutes: false,
                entityId: s.id,
                entityType: 'staff',
            })),
            news: newsData.map((n) => ({
                key: `news:${n.id}`,
                type: 'news',
                label: n.title,
                path: `/${locale === 'pl' ? 'aktualnosci' : 'news'}/${n.slug}`,
                hasDynamicRoutes: false,
                entityId: n.id,
                entityType: 'news',
            })),
            locations: locationsData.map((l) => ({
                key: `location:${l.id}`,
                type: 'location',
                label: l.name,
                path: `/locations/${l.slug}`,
                hasDynamicRoutes: false,
                entityId: l.id,
                entityType: 'location',
            })),
            countryMarkets: [
                { key: 'germany-patients', type: 'country_market', label: 'Germany Patients', path: '/plastic-surgery-germany-patients', hasDynamicRoutes: false },
                { key: 'uk-patients', type: 'country_market', label: 'UK Patients', path: '/plastic-surgery-uk-patients', hasDynamicRoutes: false },
                { key: 'usa-patients', type: 'country_market', label: 'USA Patients', path: '/plastic-surgery-usa-patients', hasDynamicRoutes: false },
                { key: 'international', type: 'country_market', label: 'International', path: '/international-plastic-surgery-poland', hasDynamicRoutes: false },
            ],
        };

        return success(hierarchy);
    } catch (e) {
        log.error('Failed to fetch page hierarchy', { route: ROUTE, error: e });
        return error('Failed to fetch page hierarchy', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
