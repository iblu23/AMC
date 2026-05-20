/**
 * SEO Command Center v3 - Dynamic Pages API
 *
 * Returns all pages including dynamic procedures for Command Center v3.
 * Merges pillar pages with procedure pages for unified SEO management.
 *
 * @route GET /api/admin/seo-command-center-v3/pages
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { pageSeoOverrides as pageSeoOverridesTable } from '@/db/schema';
import { inArray } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import {
    PAGE_SEO_KEYS,
    createEmptyPageSeoOverride,
    normalizePageSeoOverride,
    scorePageSeoOverride,
    type PageSeoKey,
    type PageSeoLocale,
} from '@/lib/pageSeoOverrides';
import { getAllProcedureSeoEntries } from '@/lib/procedureSeoCommandCenterIntegration';
import type { SupportedLocale } from '@/features/seo/types/seoCommandCenter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/pages';

/**
 * Page reference structure for Command Center v3
 */
export interface CommandCenterPageReference {
    key: string;
    label: string;
    path: string;
    type: 'pillar' | 'procedure' | 'location' | 'entity';
    locale: SupportedLocale;
    hasOverride: boolean;
    seoScore: number;
    metaTitle?: string;
    metaDescription?: string;
    category?: string;
    lastModified?: string;
}

/**
 * GET handler returns merged list of pillar pages and dynamic procedures
 */
async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const locale = (searchParams.get('locale') as SupportedLocale) || 'pl';
    const includeProcedures = searchParams.get('includeProcedures') !== 'false';
    const typeFilter = searchParams.get('type') as 'all' | 'pillar' | 'procedure' | null;

    try {
        const pages: CommandCenterPageReference[] = [];

        // Add pillar pages (static routes) — direct DB query (no cache) for live admin view
        if (!typeFilter || typeFilter === 'all' || typeFilter === 'pillar') {
            const pillarRows = await db
                .select()
                .from(pageSeoOverridesTable)
                .where(
                    inArray(pageSeoOverridesTable.pageKey, PAGE_SEO_KEYS as unknown as string[])
                );

            // Build a lookup map keyed by `${pageKey}:${locale}`
            const rowMap = new Map<string, typeof pillarRows[number]>();
            for (const row of pillarRows) {
                rowMap.set(`${row.pageKey}:${row.locale}`, row);
            }

            for (const pageKey of PAGE_SEO_KEYS) {
                const row = rowMap.get(`${pageKey}:${locale}`);
                const override = row
                    ? normalizePageSeoOverride(row, {
                          pageKey: pageKey as PageSeoKey,
                          locale: locale as PageSeoLocale,
                      })
                    : createEmptyPageSeoOverride(pageKey as PageSeoKey, locale as PageSeoLocale);

                const hasOverride = !!override.titleTag || !!override.metaDescription;
                const seoScore = override.seoScore ?? scorePageSeoOverride(override);

                pages.push({
                    key: pageKey,
                    label: getPillarPageLabel(pageKey),
                    path: pageKey === 'home' ? '/' : `/${pageKey}`,
                    type: 'pillar',
                    locale,
                    hasOverride,
                    seoScore,
                    metaTitle: override.titleTag || undefined,
                    metaDescription: override.metaDescription || undefined,
                    lastModified: override.updatedAt || undefined,
                });
            }
        }

        // Add procedure pages (dynamic routes)
        if (includeProcedures && (!typeFilter || typeFilter === 'all' || typeFilter === 'procedure')) {
            const procedures = await getAllProcedureSeoEntries(locale);

            for (const proc of procedures) {
                // Merge procedure SEO with Command Center override (override takes precedence)
                const hasOverride = proc.hasCommandCenterOverride;
                const override = proc.commandCenterOverride;

                // Calculate SEO score based on merged data
                const mergedData = createEmptyPageSeoOverride(
                    `procedure:${proc.slug}` as PageSeoKey,
                    locale as PageSeoLocale
                );

                // Apply Command Center override (single source of truth)
                if (override) {
                    mergedData.titleTag = override.titleTag || '';
                    mergedData.metaDescription = override.metaDescription || '';
                    mergedData.canonicalUrl = override.canonicalUrl || '';
                    mergedData.ogTitle = override.ogTitle || '';
                    mergedData.ogDescription = override.ogDescription || '';
                    mergedData.ogImageUrl = override.ogImageUrl || '';
                    mergedData.seoScore = override.seoScore ?? null;
                }

                const seoScore = mergedData.seoScore ?? scorePageSeoOverride(mergedData);

                pages.push({
                    key: `procedure:${proc.slug}`,
                    label: proc.name,
                    path: `/zabiegi/${proc.slug}`,
                    type: 'procedure',
                    locale,
                    hasOverride,
                    seoScore,
                    metaTitle: mergedData.titleTag || proc.metaTitle || undefined,
                    metaDescription: mergedData.metaDescription || proc.metaDescription || undefined,
                    category: proc.category || undefined,
                    lastModified: proc.updatedAt?.toISOString() || undefined,
                });
            }
        }

        // Sort: pillar pages first, then by name
        pages.sort((a, b) => {
            if (a.type === 'pillar' && b.type !== 'pillar') return -1;
            if (a.type !== 'pillar' && b.type === 'pillar') return 1;
            return a.label.localeCompare(b.label);
        });

        return success({
            pages,
            total: pages.length,
            pillarCount: pages.filter((p) => p.type === 'pillar').length,
            procedureCount: pages.filter((p) => p.type === 'procedure').length,
            withOverrides: pages.filter((p) => p.hasOverride).length,
            locale,
        });
    } catch (e) {
        log.error('Failed to list pages for Command Center', { route: ROUTE, error: e, locale });
        return error('Failed to list pages', 500);
    }
}

/**
 * Get human-readable label for pillar page keys
 */
function getPillarPageLabel(key: string): string {
    const labels: Record<string, string> = {
        home: 'Strona główna',
        zabiegi: 'Zabiegi',
        aktualnosci: 'Aktualności',
        'dla-pacjentow': 'Dla pacjentów',
        zespol: 'Zespół',
        galeria: 'Galeria',
        kontakt: 'Kontakt',
        'nasze-centrum': 'Nasze centrum',
        konsultacja: 'Konsultacja',
        cennik: 'Cennik',
        booking: 'Rezerwacja',
        'medical-travel': 'Medical Travel',
        'international-plastic-surgery-poland': 'International Patients',
        'plastic-surgery-germany-patients': 'German Patients',
        'plastic-surgery-uk-patients': 'UK Patients',
        'plastic-surgery-usa-patients': 'USA Patients',
        'polityka-prywatnosci': 'Polityka prywatności',
        regulamin: 'Regulamin',
        'polityka-cookies': 'Polityka cookies',
    };
    return labels[key] || key;
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
