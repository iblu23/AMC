/**
 * GET /api/admin/seo-quality-scoring/assessments
 *
 * List quality assessments with filtering
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { query } from '@/db/drizzle';
import type { QualityAssessment, ListAssessmentsResponse } from '@/lib/seoQualityScoring';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-quality-scoring/assessments';

async function GETHandler(request: NextRequest) {
    const requestId = crypto.randomUUID();
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);

    // Parse filters
    const minScore = searchParams.get('minScore') ? parseInt(searchParams.get('minScore')!, 10) : undefined;
    const maxScore = searchParams.get('maxScore') ? parseInt(searchParams.get('maxScore')!, 10) : undefined;
    const tier = searchParams.get('tier') || undefined;
    const reviewStatus = searchParams.get('reviewStatus') || undefined;
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    try {
        // Build WHERE clause
        const conditions: string[] = [];
        const params: (string | number)[] = [];

        if (minScore !== undefined) {
            params.push(minScore);
            conditions.push(`overall_score >= $${params.length}`);
        }
        if (maxScore !== undefined) {
            params.push(maxScore);
            conditions.push(`overall_score <= $${params.length}`);
        }
        if (tier) {
            params.push(tier);
            conditions.push(`tier = $${params.length}`);
        }
        if (reviewStatus) {
            params.push(reviewStatus);
            conditions.push(`review_status = $${params.length}`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Get assessments
        params.push(limit, offset);
        const { rows: assessments } = await query<{
            id: string;
            url: string;
            procedure_slug: string;
            location_slug: string;
            locale: string;
            overall_score: number;
            tier: string;
            indexing_recommendation: string;
            crawl_priority: string;
            dimension_scores: string;
            flags: string;
            review_status: string;
            assessed_at: string;
        }>(`
            SELECT * FROM seo_quality_assessments
            ${whereClause}
            ORDER BY assessed_at DESC
            LIMIT $${params.length - 1} OFFSET $${params.length}
        `, params);

        // Get total count
        const { rows: [{ count }] } = await query<{ count: number }>(`
            SELECT COUNT(*) as count FROM seo_quality_assessments ${whereClause}
        `, params.slice(0, -2));

        // Get stats
        const { rows: [stats] } = await query<{
            total: number;
            avg_score: number;
            excellent: number;
            good: number;
            fair: number;
            poor: number;
            critical: number;
            pending_reviews: number;
        }>(`
            SELECT
                COUNT(*) as total,
                ROUND(AVG(overall_score)::numeric, 1) as avg_score,
                COUNT(*) FILTER (WHERE tier = 'excellent') as excellent,
                COUNT(*) FILTER (WHERE tier = 'good') as good,
                COUNT(*) FILTER (WHERE tier = 'fair') as fair,
                COUNT(*) FILTER (WHERE tier = 'poor') as poor,
                COUNT(*) FILTER (WHERE tier = 'critical') as critical,
                COUNT(*) FILTER (WHERE review_status = 'pending') as pending_reviews
            FROM seo_quality_assessments
        `);

        const response: ListAssessmentsResponse = {
            assessments: assessments.map(a => ({
                id: a.id,
                url: a.url,
                procedureSlug: a.procedure_slug,
                locationSlug: a.location_slug,
                locale: a.locale,
                overallScore: a.overall_score,
                tier: a.tier as QualityAssessment['tier'],
                indexingRecommendation: a.indexing_recommendation as QualityAssessment['indexingRecommendation'],
                crawlPriority: a.crawl_priority as QualityAssessment['crawlPriority'],
                dimensions: JSON.parse(a.dimension_scores),
                flags: JSON.parse(a.flags),
                duplicateRisk: { riskLevel: 'low', similarUrls: [], similarityScores: {} },
                reviewStatus: a.review_status as QualityAssessment['reviewStatus'],
                assessedAt: a.assessed_at,
                version: '1.0.0',
                meta: {
                    processingTimeMs: 0,
                    cacheHit: false,
                    aiAssisted: false,
                    scorerVersion: '1.0.0',
                },
            })),
            total: count,
            stats: {
                totalAssessed: stats.total,
                byTier: {
                    excellent: stats.excellent,
                    good: stats.good,
                    fair: stats.fair,
                    poor: stats.poor,
                    critical: stats.critical,
                },
                byIndexingRecommendation: { index: 0, noindex: 0, review: 0 },
                byCrawlPriority: { critical: 0, high: 0, normal: 0, low: 0, none: 0 },
                averageScore: stats.avg_score,
                medianScore: stats.avg_score,
                scoreDistribution: [],
                pendingReviews: stats.pending_reviews,
                avgProcessingTimeMs: 0,
                queueDepth: 0,
                last24Hours: { assessed: 0, avgScore: 0 },
            },
        };

        return success(response);
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Failed to list assessments', {
            requestId,
            route: ROUTE,
            error: errorMessage,
        });
        return error('Failed to list assessments', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
