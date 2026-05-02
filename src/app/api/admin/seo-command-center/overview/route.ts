import { NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { seoLinkIssues } from '@/db/schema';
import { log } from '@/lib/logger';
import { listPageSeoOverrides } from '@/lib/pageSeoOverrides.server';
import {
    PAGE_SEO_KEYS,
    PAGE_SEO_LOCALES,
    parsePageSchemaMarkup,
    scorePageSeoOverride,
} from '@/lib/pageSeoOverrides';
import { loadGlobalSeoConfig, loadRobotsTxtConfig } from '@/lib/globalSeoConfig.server';
import { parseGlobalSchemaJsonLd } from '@/lib/globalSeoConfig';
import { buildHreflangAuditReport } from '@/lib/hreflangAudit';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/overview';

interface EntityHealthRow {
    entity: string;
    total: number;
    missingTitle: number;
    missingDescription: number;
    missingSchema: number;
}

async function runCount(queryText: string): Promise<number> {
    try {
        const result = await db.execute<{ count: string }>(sql.raw(queryText));
        const row = (result as unknown as { rows?: { count: string }[] }).rows?.[0];
        return Number(row?.count ?? 0);
    } catch {
        return 0;
    }
}

async function collectEntityHealth(): Promise<EntityHealthRow[]> {
    // procedures
    const procedures: EntityHealthRow = {
        entity: 'procedures',
        total: await runCount('SELECT COUNT(*)::text AS count FROM procedures'),
        missingTitle: await runCount(
            'SELECT COUNT(*)::text AS count FROM procedures WHERE seo_title IS NULL OR seo_title = \'\''
        ),
        missingDescription: await runCount(
            'SELECT COUNT(*)::text AS count FROM procedures WHERE seo_description IS NULL OR seo_description = \'\''
        ),
        missingSchema: await runCount(
            'SELECT COUNT(*)::text AS count FROM procedures WHERE schema_markup IS NULL'
        ),
    };

    // staff
    const staff: EntityHealthRow = {
        entity: 'staff',
        total: await runCount('SELECT COUNT(*)::text AS count FROM staff'),
        missingTitle: await runCount(
            'SELECT COUNT(*)::text AS count FROM staff WHERE seo_title IS NULL OR seo_title = \'\''
        ),
        missingDescription: await runCount(
            'SELECT COUNT(*)::text AS count FROM staff WHERE seo_description IS NULL OR seo_description = \'\''
        ),
        missingSchema: 0,
    };

    // news (uses seo_metadata JSON)
    const news: EntityHealthRow = {
        entity: 'news',
        total: await runCount('SELECT COUNT(*)::text AS count FROM news'),
        missingTitle: await runCount(
            'SELECT COUNT(*)::text AS count FROM news WHERE seo_metadata IS NULL OR seo_metadata->>\'seoTitle\' IS NULL OR seo_metadata->>\'seoTitle\' = \'\''
        ),
        missingDescription: await runCount(
            'SELECT COUNT(*)::text AS count FROM news WHERE seo_metadata IS NULL OR seo_metadata->>\'metaDescription\' IS NULL OR seo_metadata->>\'metaDescription\' = \'\''
        ),
        missingSchema: 0,
    };

    // patient_content
    const patients: EntityHealthRow = {
        entity: 'patient_content',
        total: await runCount('SELECT COUNT(*)::text AS count FROM patient_content'),
        missingTitle: await runCount(
            'SELECT COUNT(*)::text AS count FROM patient_content WHERE seo_metadata IS NULL OR seo_metadata->>\'seoTitle\' IS NULL OR seo_metadata->>\'seoTitle\' = \'\''
        ),
        missingDescription: await runCount(
            'SELECT COUNT(*)::text AS count FROM patient_content WHERE seo_metadata IS NULL OR seo_metadata->>\'metaDescription\' IS NULL OR seo_metadata->>\'metaDescription\' = \'\''
        ),
        missingSchema: 0,
    };

    // locations
    const locations: EntityHealthRow = {
        entity: 'locations',
        total: await runCount('SELECT COUNT(*)::text AS count FROM locations'),
        missingTitle: await runCount(
            'SELECT COUNT(*)::text AS count FROM locations WHERE meta_title IS NULL OR meta_title = \'\''
        ),
        missingDescription: await runCount(
            'SELECT COUNT(*)::text AS count FROM locations WHERE meta_description IS NULL OR meta_description = \'\''
        ),
        missingSchema: 0,
    };

    // content_locations
    const contentLocations: EntityHealthRow = {
        entity: 'content_locations',
        total: await runCount('SELECT COUNT(*)::text AS count FROM content_locations'),
        missingTitle: await runCount(
            'SELECT COUNT(*)::text AS count FROM content_locations WHERE title_variant IS NULL OR title_variant = \'\''
        ),
        missingDescription: await runCount(
            'SELECT COUNT(*)::text AS count FROM content_locations WHERE description_variant IS NULL OR description_variant = \'\''
        ),
        missingSchema: await runCount(
            'SELECT COUNT(*)::text AS count FROM content_locations WHERE schema_markup IS NULL'
        ),
    };

    return [procedures, staff, news, patients, locations, contentLocations];
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const [overrides, globals, robots, entityHealth, linkIssueCounts, hreflangAudit] = await Promise.all([
            listPageSeoOverrides(),
            loadGlobalSeoConfig(),
            loadRobotsTxtConfig(),
            collectEntityHealth(),
            db
                .select({
                    issueType: seoLinkIssues.issueType,
                    count: sql<number>`count(*)::int`,
                })
                .from(seoLinkIssues)
                .where(sql`${seoLinkIssues.isResolved} = 0`)
                .groupBy(seoLinkIssues.issueType)
                .catch(() => [] as { issueType: string; count: number }[]),
            buildHreflangAuditReport().catch(() => ({
                summary: {
                    auditedSources: 0,
                    issueCount: 0,
                    errorCount: 0,
                    warningCount: 0,
                    sourcesWithIssues: 0,
                },
                issues: [],
                sources: [],
            })),
        ]);

        const brokenLinks = linkIssueCounts.filter((r) => r.issueType === 'broken_internal_link').reduce((a, r) => a + r.count, 0);
        const orphanPages = linkIssueCounts.filter((r) => r.issueType === 'orphan_page').reduce((a, r) => a + r.count, 0);
        const openLinkIssues = linkIssueCounts.reduce((a, r) => a + r.count, 0);

        const expectedRows = PAGE_SEO_KEYS.length * PAGE_SEO_LOCALES.length;
        const totalScore = overrides.reduce(
            (acc, o) => acc + (o.seoScore ?? scorePageSeoOverride(o)),
            0
        );
        const pagesCoverage = Math.round((overrides.length / Math.max(1, expectedRows)) * 100);
        const averageScore = overrides.length > 0 ? Math.round(totalScore / overrides.length) : 0;

        // Duplicate titles across pages (case-insensitive)
        const titleMap = new Map<string, string[]>();
        for (const o of overrides) {
            const key = o.titleTag.trim().toLowerCase();
            if (!key) continue;
            const list = titleMap.get(key) ?? [];
            list.push(`${o.pageKey}/${o.locale}`);
            titleMap.set(key, list);
        }
        const duplicateTitles = [...titleMap.entries()]
            .filter(([, v]) => v.length > 1)
            .map(([title, pages]) => ({ title, pages }));

        const schemaCoverageByEntity = entityHealth.map((row) => {
            const withSchema = Math.max(0, row.total - row.missingSchema);
            return {
                entity: row.entity,
                total: row.total,
                withSchema,
                percent: row.total > 0 ? Math.round((withSchema / row.total) * 100) : 100,
            };
        });

        const totalMissingTitles = entityHealth.reduce((a, r) => a + r.missingTitle, 0);
        const totalMissingDescriptions = entityHealth.reduce((a, r) => a + r.missingDescription, 0);

        return success({
            summary: {
                averageScore,
                pagesCoverage,
                totalOverrides: overrides.length,
                expectedOverrides: expectedRows,
                duplicateTitleCount: duplicateTitles.length,
                totalMissingTitles,
                totalMissingDescriptions,
                brokenLinks,
                orphanPages,
                openLinkIssues,
                hreflangIssueCount: hreflangAudit.summary.issueCount,
                hreflangSourcesWithIssues: hreflangAudit.summary.sourcesWithIssues,
                globalsConfigured:
                    globals.defaultOgImageUrl.length > 0 ||
                    globals.titleTemplate.length > 0 ||
                    parseGlobalSchemaJsonLd(globals.organizationSchemaJsonLd) !== null,
                robotsRulesCount: robots.rules.length,
            },
            hreflangAudit: {
                ...hreflangAudit.summary,
                issues: hreflangAudit.issues.slice(0, 8),
            },
            entityHealth,
            schemaCoverageByEntity,
            duplicateTitles,
            overrides: overrides.map((o) => ({
                pageKey: o.pageKey,
                locale: o.locale,
                titleTag: o.titleTag,
                metaDescription: o.metaDescription,
                seoScore: o.seoScore ?? scorePageSeoOverride(o),
                hasSchema: parsePageSchemaMarkup(o.schemaMarkup) !== null,
                updatedAt: o.updatedAt,
            })),
        });
    } catch (e) {
        log.error('Failed to build SEO command-center overview', { route: ROUTE, error: e });
        return error('Failed to build SEO overview', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
