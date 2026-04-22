import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { listPageSeoOverrides } from '@/lib/pageSeoOverrides.server';
import {
    PAGE_SEO_KEYS,
    PAGE_SEO_LOCALES,
    createEmptyPageSeoOverride,
    scorePageSeoOverride,
    type PageSeoKey,
    type PageSeoLocale,
    type PageSeoOverride,
} from '@/lib/pageSeoOverrides';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/pages';

/**
 * GET /api/admin/seo-command-center/pages
 *
 * Returns an exhaustive matrix of (pageKey × locale) overrides. Rows that
 * don't exist in the DB are returned as empty placeholders so the client can
 * render the full grid without a separate list-of-keys request. Each row has
 * a computed score for the overview dashboard.
 */
async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const stored = await listPageSeoOverrides();
        const storedMap = new Map<string, PageSeoOverride>();
        for (const row of stored) {
            storedMap.set(`${row.pageKey}::${row.locale}`, row);
        }

        const matrix: PageSeoOverride[] = [];
        for (const pageKey of PAGE_SEO_KEYS) {
            for (const locale of PAGE_SEO_LOCALES) {
                const existing = storedMap.get(`${pageKey}::${locale}`);
                matrix.push(
                    existing ?? createEmptyPageSeoOverride(pageKey as PageSeoKey, locale as PageSeoLocale)
                );
            }
        }

        const rows = matrix.map((row) => ({
            ...row,
            seoScore: row.seoScore ?? scorePageSeoOverride(row),
        }));

        return success({
            rows,
            total: rows.length,
            keys: PAGE_SEO_KEYS,
            locales: PAGE_SEO_LOCALES,
        });
    } catch (e) {
        log.error('Failed to list page SEO overrides', { route: ROUTE, error: e });
        return error('Failed to list page SEO overrides', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
