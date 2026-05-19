/**
 * Indexability Audit API
 *
 * AMC 21-System Mesh: SEO Intelligence (System 9) + Internal Linking (System 15)
 *
 * Identifies URLs that are "Discovered - currently not indexed" by detecting
 * mismatches between sitemap inclusion and actual page indexability.
 */

import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log } from '@/lib/logger';
import { query } from '@/db/drizzle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/indexability-audit';

interface IndexabilityIssue {
    url: string;
    type: 'sitemap_includes_but_noindex' | 'thin_content' | 'canonical_conflict' | 'missing_internal_links';
    severity: 'high' | 'medium' | 'low';
    details: string;
    recommendation: string;
}

interface AuditResult {
    totalInSitemap: number;
    wouldBeIndexed: number;
    wouldBeNoindex: number;
    issues: IndexabilityIssue[];
    summary: {
        robotsNoindex: number;
        canonicalConflict: number;
        thinContent: number;
        missingInternalLinks: number;
    };
}

async function runIndexabilityAudit(): Promise<AuditResult> {
    const MIN_PROCEDURE_WORDS = 80;
    const MIN_VIRTUAL_PAGE_WORDS = 80;

    // Get all procedure×location combinations that would be in sitemap
    const { rows: allCandidates } = await query<{
        procedure_slug: string;
        location_slug: string;
        procedure_words: number;
        robots_directives: string | null;
        canonical_url: string | null;
        content_words: number;
        content_location_exists: boolean;
    }>(
        `SELECT
            p.slug AS procedure_slug,
            l.slug AS location_slug,
            COALESCE(LENGTH(TRIM(CONCAT_WS(' ', p.description, p.detailed_description))) - LENGTH(REPLACE(TRIM(CONCAT_WS(' ', p.description, p.detailed_description)), ' ', '')) + 1, 0) AS procedure_words,
            cl.robots_directives,
            cl.canonical_url,
            COALESCE(LENGTH(TRIM(CONCAT_WS(' ', cl.content_variant, cl.ai_generated_content))) - LENGTH(REPLACE(TRIM(CONCAT_WS(' ', cl.content_variant, cl.ai_generated_content)), ' ', '')) + 1, 0) AS content_words,
            cl.id IS NOT NULL AS content_location_exists
         FROM procedures p
         CROSS JOIN locations l
         LEFT JOIN content_locations cl
           ON cl.entity_type = 'procedure'
           AND cl.entity_id = p.id
           AND cl.location_id = l.id
           AND COALESCE(cl.is_deleted, 0) = 0
           AND COALESCE(cl.is_published, 1) = 1
         WHERE p.is_active = 1
           AND COALESCE(p.is_archived, 0) = 0
           AND p.slug IS NOT NULL
           AND TRIM(p.slug) <> ''
           AND l.is_active = 1
           AND l.slug IS NOT NULL
           AND TRIM(l.slug) <> ''`
    );

    const issues: IndexabilityIssue[] = [];
    let wouldBeIndexed = 0;
    let wouldBeNoindex = 0;

    for (const row of allCandidates) {
        const url = `/zabiegi/${row.procedure_slug}/${row.location_slug}`;
        const reasons: string[] = [];

        // Check procedure content threshold
        if (row.procedure_words < MIN_PROCEDURE_WORDS) {
            reasons.push('procedure_content_below_threshold');
        }

        // Check robots directives
        const hasNoindex = row.robots_directives?.toLowerCase().includes('noindex') ?? false;
        if (hasNoindex) {
            reasons.push('robots_noindex');
        }

        // Check canonical conflicts
        const canonical = row.canonical_url?.trim() ?? '';
        const expectedPath = `/zabiegi/${row.procedure_slug}/${row.location_slug}`;
        const isCanonicalConflict = canonical !== '' && canonical !== expectedPath && !canonical.includes(expectedPath);
        if (isCanonicalConflict) {
            reasons.push('canonical_points_elsewhere');
        }

        // Check thin local content
        if (row.content_location_exists && row.content_words > 0 && row.content_words < MIN_VIRTUAL_PAGE_WORDS) {
            reasons.push('local_override_below_threshold');
        }

        const isIndexable = reasons.length === 0;

        if (isIndexable) {
            wouldBeIndexed++;
        } else {
            wouldBeNoindex++;

            // Map to human-readable issues
            if (hasNoindex) {
                issues.push({
                    url,
                    type: 'sitemap_includes_but_noindex',
                    severity: 'high',
                    details: `Page has robots_directives containing 'noindex': ${row.robots_directives}`,
                    recommendation: 'Either remove the noindex directive from content_locations, or remove this URL from the sitemap if intentional.',
                });
            }

            if (isCanonicalConflict) {
                issues.push({
                    url,
                    type: 'canonical_conflict',
                    severity: 'high',
                    details: `Canonical URL (${row.canonical_url}) points to a different path than the page URL (${expectedPath})`,
                    recommendation: 'Fix the canonical_url in content_locations to match the page URL, or set it to null for self-canonical.',
                });
            }

            if (row.content_location_exists && row.content_words > 0 && row.content_words < MIN_VIRTUAL_PAGE_WORDS) {
                issues.push({
                    url,
                    type: 'thin_content',
                    severity: 'medium',
                    details: `Content location exists but has only ${row.content_words} words (minimum: ${MIN_VIRTUAL_PAGE_WORDS})`,
                    recommendation: 'Add more content to the content_location (content_variant or ai_generated_content), or remove the content_location entry to fall back to procedure-only content.',
                });
            }

            if (row.procedure_words < MIN_PROCEDURE_WORDS) {
                issues.push({
                    url,
                    type: 'thin_content',
                    severity: 'medium',
                    details: `Procedure has only ${row.procedure_words} words of description (minimum: ${MIN_PROCEDURE_WORDS})`,
                    recommendation: 'Expand the procedure description and detailed_description fields.',
                });
            }
        }
    }

    // Check for internal linking issues
    const { rows: internalLinkData } = await query<{
        procedure_slug: string;
        location_slug: string;
        has_internal_links: boolean;
    }>(
        `SELECT
            p.slug AS procedure_slug,
            l.slug AS location_slug,
            EXISTS (
                SELECT 1 FROM location_faqs lf
                WHERE lf.entity_type = 'procedure'
                AND lf.entity_id = p.id
                AND lf.location_id = l.id
                AND lf.is_published = 1
            ) OR EXISTS (
                SELECT 1 FROM staff_procedures sp
                JOIN staff s ON s.id = sp.staff_id
                WHERE sp.procedure_id = p.id
                AND s.is_active = 1
            ) AS has_internal_links
         FROM procedures p
         CROSS JOIN locations l
         LEFT JOIN content_locations cl
           ON cl.entity_type = 'procedure'
           AND cl.entity_id = p.id
           AND cl.location_id = l.id
           AND COALESCE(cl.is_deleted, 0) = 0
           AND COALESCE(cl.is_published, 1) = 1
         WHERE p.is_active = 1
           AND COALESCE(p.is_archived, 0) = 0
           AND p.slug IS NOT NULL
           AND TRIM(p.slug) <> ''
           AND l.is_active = 1
           AND l.slug IS NOT NULL
           AND TRIM(l.slug) <> ''
           AND (cl.robots_directives IS NULL OR LOWER(cl.robots_directives) NOT LIKE '%noindex%')
           AND (
             cl.canonical_url IS NULL
             OR TRIM(cl.canonical_url) = ''
             OR TRIM(cl.canonical_url) = '/zabiegi/' || p.slug || '/' || l.slug
           )`
    );

    let missingInternalLinks = 0;
    for (const row of internalLinkData) {
        if (!row.has_internal_links) {
            missingInternalLinks++;
            issues.push({
                url: `/zabiegi/${row.procedure_slug}/${row.location_slug}`,
                type: 'missing_internal_links',
                severity: 'low',
                details: 'Page has no FAQ entries or linked physicians - weak internal linking signals',
                recommendation: 'Add location-specific FAQs or ensure at least one physician is linked to this procedure for stronger internal linking.',
            });
        }
    }

    return {
        totalInSitemap: allCandidates.length,
        wouldBeIndexed,
        wouldBeNoindex,
        issues: issues.sort((a, b) => {
            const severityOrder = { high: 0, medium: 1, low: 2 };
            return severityOrder[a.severity] - severityOrder[b.severity];
        }),
        summary: {
            robotsNoindex: issues.filter(i => i.type === 'sitemap_includes_but_noindex').length,
            canonicalConflict: issues.filter(i => i.type === 'canonical_conflict').length,
            thinContent: issues.filter(i => i.type === 'thin_content').length,
            missingInternalLinks,
        },
    };
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const result = await runIndexabilityAudit();
        log.info('Indexability audit completed', { route: ROUTE, adminId: auth.user.id, summary: result.summary });
        return success(result);
    } catch (e) {
        log.error('Failed to run indexability audit', { route: ROUTE, error: e });
        return error('Failed to run indexability audit', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
