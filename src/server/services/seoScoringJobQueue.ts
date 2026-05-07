/**
 * SEO Quality Scoring Job Queue Service
 * Async queue processing for millions of URLs
 *
 * AMC 21-System Architecture:
 * - System 18: Analytics & Feedback Intelligence
 */

import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { assessQuality } from './seoQualityScoringEngine';
import type {
    ScoringJob,
    ScoringBatch,
    ScoringBatchFilters,
    QualityAssessment,
    EditorialReviewItem,
    QualityScoringStats,
} from '@/lib/seoQualityScoring';

// ============================================================================
// CONFIGURATION
// ============================================================================

const JOB_LOCK_TIMEOUT_MS = 300000; // 5 minutes
const MAX_CONCURRENT_JOBS = 5;
const BATCH_SIZE = 50;

// ============================================================================
// JOB QUEUE OPERATIONS
// ============================================================================

export async function createScoringJob(
    url: string,
    procedureSlug: string,
    locationSlug: string,
    locale: string,
    priority = 5,
    batchId?: string
): Promise<ScoringJob> {
    const { rows } = await query<ScoringJob>(`
        INSERT INTO seo_scoring_jobs (url, procedure_slug, location_slug, locale, priority, batch_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (url) DO UPDATE SET
            status = 'pending',
            priority = GREATEST(seo_scoring_jobs.priority, $5),
            retry_count = 0,
            error = NULL,
            updated_at = NOW()
        RETURNING *
    `, [url, procedureSlug, locationSlug, locale, priority, batchId]);

    log.info('Scoring job created', { jobId: rows[0].id, url, priority });
    return rows[0];
}

export async function createBatchScoringJobs(
    urls: Array<{ url: string; procedureSlug: string; locationSlug: string; locale: string }>,
    priority = 5,
    batchId?: string
): Promise<number> {
    if (urls.length === 0) return 0;

    const values = urls.map((u, i) =>
        `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4}, ${priority}, ${batchId ? `$${i * 4 + 5}` : 'NULL'})`
    ).join(', ');

    const params = urls.flatMap(u => [u.url, u.procedureSlug, u.locationSlug, u.locale]);
    if (batchId) params.push(batchId);

    const { rowCount } = await query(`
        INSERT INTO seo_scoring_jobs (url, procedure_slug, location_slug, locale, priority, batch_id)
        VALUES ${values}
        ON CONFLICT (url) DO UPDATE SET
            status = CASE WHEN seo_scoring_jobs.status = 'completed' THEN 'pending' ELSE seo_scoring_jobs.status END,
            priority = GREATEST(seo_scoring_jobs.priority, ${priority}),
            updated_at = NOW()
    `, params);

    log.info('Batch scoring jobs created', { count: urls.length, batchId });
    return rowCount || 0;
}

export async function claimNextJob(workerId: string): Promise<ScoringJob | null> {
    const lockUntil = new Date(Date.now() + JOB_LOCK_TIMEOUT_MS);

    const { rows } = await query<ScoringJob>(`
        UPDATE seo_scoring_jobs
        SET status = 'processing',
            worker_id = $1,
            locked_until = $2,
            started_at = COALESCE(started_at, NOW())
        WHERE id = (
            SELECT id FROM seo_scoring_jobs
            WHERE status IN ('pending', 'queued', 'retrying')
                AND (locked_until IS NULL OR locked_until < NOW())
            ORDER BY priority DESC, created_at ASC
            LIMIT 1
            FOR UPDATE SKIP LOCKED
        )
        RETURNING *
    `, [workerId, lockUntil]);

    return rows[0] || null;
}

export async function completeJob(
    jobId: string,
    assessmentId: string,
    processingTimeMs: number
): Promise<void> {
    await query(`
        UPDATE seo_scoring_jobs
        SET status = 'completed',
            assessment_id = $2,
            completed_at = NOW(),
            worker_id = NULL,
            locked_until = NULL
        WHERE id = $1
    `, [jobId, assessmentId]);

    // Update batch progress if applicable
    await query(`
        UPDATE seo_scoring_batches
        SET processed_urls = processed_urls + 1
        WHERE id = (SELECT batch_id FROM seo_scoring_jobs WHERE id = $1)
    `, [jobId]);
}

export async function failJob(jobId: string, error: string): Promise<void> {
    await query(`
        UPDATE seo_scoring_jobs
        SET retry_count = retry_count + 1,
            error = $2,
            status = CASE
                WHEN retry_count >= max_retries THEN 'failed'
                ELSE 'retrying'
            END,
            worker_id = NULL,
            locked_until = NULL
        WHERE id = $1
    `, [jobId, error]);

    // Update batch failed count
    await query(`
        UPDATE seo_scoring_batches
        SET failed_urls = failed_urls + 1
        WHERE id = (SELECT batch_id FROM seo_scoring_jobs WHERE id = $1)
          AND (SELECT status FROM seo_scoring_jobs WHERE id = $1) = 'failed'
    `, [jobId]);
}

export async function releaseJobLock(jobId: string): Promise<void> {
    await query(`
        UPDATE seo_scoring_jobs
        SET worker_id = NULL,
            locked_until = NULL,
            status = CASE
                WHEN status = 'processing' THEN 'queued'
                ELSE status
            END
        WHERE id = $1
    `, [jobId]);
}

// ============================================================================
// BATCH OPERATIONS
// ============================================================================

export async function createScoringBatch(
    name: string,
    description: string | undefined,
    filters: ScoringBatchFilters,
    createdBy: number
): Promise<ScoringBatch> {
    const { rows } = await query<ScoringBatch>(`
        INSERT INTO seo_scoring_batches (name, description, filters, created_by)
        VALUES ($1, $2, $3, $4)
        RETURNING *
    `, [name, description, JSON.stringify(filters), createdBy]);

    log.info('Scoring batch created', { batchId: rows[0].id, name });
    return rows[0];
}

export async function populateBatchFromFilters(batchId: string, filters: ScoringBatchFilters): Promise<number> {
    // Build query to find matching URLs from virtual SEO catalog
    let whereClause = 'p.is_active = 1 AND COALESCE(p.is_archived, 0) = 0 AND l.is_active = 1';
    const params: (string | number)[] = [];

    const locales = filters.locales;
    if (locales?.length) {
        params.push(...locales);
        whereClause += ` AND cl.locale IN (${locales.map((_, i) => `$${params.length - locales.length + i + 1}`).join(',')})`;
    }

    const procedureSlugs = filters.procedureSlugs;
    if (procedureSlugs?.length) {
        params.push(...procedureSlugs);
        whereClause += ` AND p.slug IN (${procedureSlugs.map((_, i) => `$${params.length - procedureSlugs.length + i + 1}`).join(',')})`;
    }

    const locationSlugs = filters.locationSlugs;
    if (locationSlugs?.length) {
        params.push(...locationSlugs);
        whereClause += ` AND l.slug IN (${locationSlugs.map((_, i) => `$${params.length - locationSlugs.length + i + 1}`).join(',')})`;
    }

    // Get matching URLs
    const { rows } = await query<{ url: string; procedure_slug: string; location_slug: string; locale: string }>(`
        SELECT
            CONCAT('/', COALESCE(cl.locale, 'pl'), '/zabiegi/', p.slug, '/', l.slug) as url,
            p.slug as procedure_slug,
            l.slug as location_slug,
            COALESCE(cl.locale, 'pl') as locale
        FROM procedures p
        CROSS JOIN locations l
        LEFT JOIN content_locations cl ON cl.entity_type = 'procedure'
            AND cl.entity_id = p.id
            AND cl.location_id = l.id
            AND COALESCE(cl.is_deleted, 0) = 0
        WHERE ${whereClause}
        ${filters.sampleSize ? `LIMIT ${filters.sampleSize}` : ''}
    `, params);

    // Create jobs for each URL
    const urls = rows.map(r => ({
        url: r.url,
        procedureSlug: r.procedure_slug,
        locationSlug: r.location_slug,
        locale: r.locale,
    }));

    const jobCount = await createBatchScoringJobs(urls, 5, batchId);

    // Update batch total
    await query(`
        UPDATE seo_scoring_batches
        SET total_urls = $2,
            status = 'pending'
        WHERE id = $1
    `, [batchId, jobCount]);

    return jobCount;
}

export async function startBatch(batchId: string): Promise<void> {
    await query(`
        UPDATE seo_scoring_batches
        SET status = 'running',
            started_at = NOW()
        WHERE id = $1 AND status = 'pending'
    `, [batchId]);
}

export async function completeBatch(batchId: string): Promise<void> {
    await query(`
        UPDATE seo_scoring_batches
        SET status = 'completed',
            completed_at = NOW()
        WHERE id = $1
    `, [batchId]);
}

export async function cancelBatch(batchId: string): Promise<void> {
    await query(`
        UPDATE seo_scoring_batches
        SET status = 'cancelled'
        WHERE id = $1 AND status IN ('pending', 'running')
    `, [batchId]);

    // Cancel pending jobs
    await query(`
        UPDATE seo_scoring_jobs
        SET status = 'cancelled'
        WHERE batch_id = $1 AND status IN ('pending', 'queued', 'retrying')
    `, [batchId]);
}

// ============================================================================
// ASSESSMENT STORAGE
// ============================================================================

export async function storeAssessment(assessment: QualityAssessment): Promise<void> {
    await query(`
        INSERT INTO seo_quality_assessments (
            id, url, procedure_slug, location_slug, locale,
            overall_score, tier, indexing_recommendation, crawl_priority,
            dimension_scores, flags, duplicate_risk,
            review_status, version, processing_time_ms, ai_assisted, scorer_version
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
        ON CONFLICT (url) DO UPDATE SET
            overall_score = EXCLUDED.overall_score,
            tier = EXCLUDED.tier,
            indexing_recommendation = EXCLUDED.indexing_recommendation,
            crawl_priority = EXCLUDED.crawl_priority,
            dimension_scores = EXCLUDED.dimension_scores,
            flags = EXCLUDED.flags,
            duplicate_risk = EXCLUDED.duplicate_risk,
            review_status = EXCLUDED.review_status,
            version = EXCLUDED.version,
            processing_time_ms = EXCLUDED.processing_time_ms,
            ai_assisted = EXCLUDED.ai_assisted,
            scorer_version = EXCLUDED.scorer_version,
            assessed_at = EXCLUDED.assessed_at,
            updated_at = NOW()
    `, [
        assessment.id,
        assessment.url,
        assessment.procedureSlug,
        assessment.locationSlug,
        assessment.locale,
        assessment.overallScore,
        assessment.tier,
        assessment.indexingRecommendation,
        assessment.crawlPriority,
        JSON.stringify(assessment.dimensions),
        JSON.stringify(assessment.flags),
        JSON.stringify(assessment.duplicateRisk),
        assessment.reviewStatus,
        assessment.version,
        assessment.meta.processingTimeMs,
        assessment.meta.aiAssisted,
        assessment.meta.scorerVersion,
    ]);

    // Create editorial review if needed
    if (assessment.reviewStatus === 'pending') {
        await createEditorialReview(assessment);
    }
}

export async function getAssessmentByUrl(url: string): Promise<QualityAssessment | null> {
    const { rows } = await query<{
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
        duplicate_risk: string;
        review_status: string;
        version: string;
        processing_time_ms: number;
        ai_assisted: boolean;
        scorer_version: string;
        assessed_at: string;
    }>(`
        SELECT * FROM seo_quality_assessments WHERE url = $1
    `, [url]);

    if (!rows[0]) return null;

    const row = rows[0];
    return {
        id: row.id,
        url: row.url,
        procedureSlug: row.procedure_slug,
        locationSlug: row.location_slug,
        locale: row.locale,
        overallScore: row.overall_score,
        tier: row.tier as QualityAssessment['tier'],
        indexingRecommendation: row.indexing_recommendation as QualityAssessment['indexingRecommendation'],
        crawlPriority: row.crawl_priority as QualityAssessment['crawlPriority'],
        dimensions: JSON.parse(row.dimension_scores),
        flags: JSON.parse(row.flags),
        duplicateRisk: JSON.parse(row.duplicate_risk),
        reviewStatus: row.review_status as QualityAssessment['reviewStatus'],
        assessedAt: row.assessed_at,
        version: row.version,
        meta: {
            processingTimeMs: row.processing_time_ms,
            cacheHit: false,
            aiAssisted: row.ai_assisted,
            scorerVersion: row.scorer_version,
        },
    } as QualityAssessment;
}

// ============================================================================
// EDITORIAL REVIEW QUEUE
// ============================================================================

async function createEditorialReview(assessment: QualityAssessment): Promise<void> {
    // Determine priority based on score and flags
    let priority: EditorialReviewItem['priority'] = 'medium';
    if (assessment.overallScore < 30) priority = 'urgent';
    else if (assessment.overallScore < 50) priority = 'high';

    await query(`
        INSERT INTO seo_editorial_reviews (
            assessment_id, url, title, overall_score, flags, status, priority
        ) VALUES ($1, $2, $3, $4, $5, 'pending', $6)
        ON CONFLICT (assessment_id) DO NOTHING
    `, [
        assessment.id,
        assessment.url,
        `${assessment.procedureSlug} - ${assessment.locationSlug}`,
        assessment.overallScore,
        JSON.stringify(assessment.flags),
        priority,
    ]);
}

export async function getReviewQueue(
    status?: string,
    assignedTo?: number,
    limit = 50,
    offset = 0
): Promise<{ reviews: EditorialReviewItem[]; total: number }> {
    const whereClause = [
        status ? `status = '${status}'` : null,
        assignedTo ? `assigned_to = ${assignedTo}` : null,
    ].filter(Boolean).join(' AND ');

    const { rows: reviews } = await query<EditorialReviewItem>(`
        SELECT * FROM seo_editorial_reviews
        ${whereClause ? `WHERE ${whereClause}` : ''}
        ORDER BY
            CASE priority
                WHEN 'urgent' THEN 1
                WHEN 'high' THEN 2
                WHEN 'medium' THEN 3
                ELSE 4
            END,
            created_at DESC
        LIMIT $1 OFFSET $2
    `, [limit, offset]);

    const { rows: [{ count }] } = await query<{ count: number }>(`
        SELECT COUNT(*) as count FROM seo_editorial_reviews
        ${whereClause ? `WHERE ${whereClause}` : ''}
    `);

    return { reviews, total: count };
}

export async function assignReview(reviewId: string, adminUserId: number): Promise<void> {
    await query(`
        UPDATE seo_editorial_reviews
        SET assigned_to = $2,
            assigned_at = NOW(),
            status = 'in_review'
        WHERE id = $1
    `, [reviewId, adminUserId]);
}

export async function submitReview(
    reviewId: string,
    decision: 'approve' | 'reject' | 'escalate' | 'request_changes',
    notes?: string
): Promise<void> {
    await query(`
        UPDATE seo_editorial_reviews
        SET review_decision = $2,
            review_notes = $3,
            reviewed_at = NOW(),
            status = CASE $2
                WHEN 'approve' THEN 'approved'
                WHEN 'reject' THEN 'rejected'
                WHEN 'escalate' THEN 'escalated'
                ELSE 'pending'
            END
        WHERE id = $1
    `, [reviewId, decision, notes]);

    // Update assessment review status
    await query(`
        UPDATE seo_quality_assessments
        SET review_status = (
            SELECT status FROM seo_editorial_reviews WHERE id = $1
        ),
            reviewed_at = NOW(),
            review_notes = $2,
            review_decision = $3
        WHERE id = (SELECT assessment_id FROM seo_editorial_reviews WHERE id = $1)
    `, [reviewId, notes, decision]);
}

// ============================================================================
// STATS & MONITORING
// ============================================================================

export async function getScoringStats(): Promise<QualityScoringStats> {
    const { rows } = await query<{
        total_assessed: number;
        excellent_count: number;
        good_count: number;
        fair_count: number;
        poor_count: number;
        critical_count: number;
        index_count: number;
        noindex_count: number;
        review_count: number;
        high_priority: number;
        normal_priority: number;
        low_priority: number;
        none_priority: number;
        average_score: number;
        pending_reviews: number;
        assessed_24h: number;
        avg_processing_ms: number;
        pending_jobs: number;
    }>(`
        SELECT
            COUNT(*) as total_assessed,
            COUNT(*) FILTER (WHERE tier = 'excellent') as excellent_count,
            COUNT(*) FILTER (WHERE tier = 'good') as good_count,
            COUNT(*) FILTER (WHERE tier = 'fair') as fair_count,
            COUNT(*) FILTER (WHERE tier = 'poor') as poor_count,
            COUNT(*) FILTER (WHERE tier = 'critical') as critical_count,
            COUNT(*) FILTER (WHERE indexing_recommendation = 'index') as index_count,
            COUNT(*) FILTER (WHERE indexing_recommendation = 'noindex') as noindex_count,
            COUNT(*) FILTER (WHERE indexing_recommendation = 'review') as review_count,
            COUNT(*) FILTER (WHERE crawl_priority = 'high') as high_priority,
            COUNT(*) FILTER (WHERE crawl_priority = 'normal') as normal_priority,
            COUNT(*) FILTER (WHERE crawl_priority = 'low') as low_priority,
            COUNT(*) FILTER (WHERE crawl_priority = 'none') as none_priority,
            ROUND(AVG(overall_score)::numeric, 1) as average_score,
            COUNT(*) FILTER (WHERE review_status = 'pending') as pending_reviews,
            COUNT(*) FILTER (WHERE assessed_at > NOW() - INTERVAL '24 hours') as assessed_24h,
            ROUND(AVG(processing_time_ms)::numeric, 0) as avg_processing_ms,
            (SELECT COUNT(*) FROM seo_scoring_jobs WHERE status IN ('pending', 'queued')) as pending_jobs
        FROM seo_quality_assessments
    `);

    const row = rows[0];

    return {
        totalAssessed: row.total_assessed,
        byTier: {
            excellent: row.excellent_count,
            good: row.good_count,
            fair: row.fair_count,
            poor: row.poor_count,
            critical: row.critical_count,
        },
        byIndexingRecommendation: {
            index: row.index_count,
            noindex: row.noindex_count,
            review: row.review_count,
        },
        byCrawlPriority: {
            critical: 0,
            high: row.high_priority,
            normal: row.normal_priority,
            low: row.low_priority,
            none: row.none_priority,
        },
        averageScore: row.average_score,
        medianScore: row.average_score, // Approximation
        scoreDistribution: [], // Would need histogram query
        pendingReviews: row.pending_reviews,
        avgProcessingTimeMs: row.avg_processing_ms,
        queueDepth: row.pending_jobs,
        last24Hours: {
            assessed: row.assessed_24h,
            avgScore: row.average_score,
        },
    };
}

export async function cleanupStaleJobs(): Promise<number> {
    const { rowCount } = await query(`
        UPDATE seo_scoring_jobs
        SET status = 'queued',
            worker_id = NULL,
            locked_until = NULL
        WHERE status = 'processing'
            AND locked_until < NOW()
    `);

    if (rowCount && rowCount > 0) {
        log.warn('Cleaned up stale jobs', { count: rowCount });
    }

    return rowCount || 0;
}
