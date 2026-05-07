/**
 * Sitemap Intelligence Service - Crawl Intelligence Platform
 * Enterprise-grade sitemap management with health metrics
 *
 * AMC 21-System Architecture:
 * - System 9: SEO Intelligence Engine
 * - System 14: Structured Data & Rich Snippets
 */

import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import type {
    SitemapShard,
    SitemapUrlEntry,
    SitemapHealthMetrics,
    SitemapDiff,
    SitemapAnomaly,
    SitemapDashboardSummary,
    ShardMetrics,
    RegenerationJob,
    StaleUrlDetection,
    ShardBalanceAnalysis,
    SitemapShardDetail,
} from '@/lib/sitemapIntelligence';

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
    MAX_URLS_PER_SHARD: 45000,
    MAX_SHARD_SIZE_BYTES: 45 * 1024 * 1024, // 45MB
    MIN_URLS_PER_SHARD: 1000,
    STALE_THRESHOLD_DAYS: 90,
    HEALTH_CACHE_TTL_MS: 300000, // 5 minutes
};

// ============================================================================
// SHARD MANAGEMENT
// ============================================================================

export async function getShards(
    filters?: {
        type?: string;
        locale?: string;
        status?: string;
        limit?: number;
        offset?: number;
    }
): Promise<SitemapShard[]> {
    const conditions: string[] = ['status != \'deprecated\''];
    const params: (string | number)[] = [];

    if (filters?.type) {
        params.push(filters.type);
        conditions.push(`type = $${params.length}`);
    }
    if (filters?.locale) {
        params.push(filters.locale);
        conditions.push(`locale = $${params.length}`);
    }
    if (filters?.status) {
        params.push(filters.status);
        conditions.push(`status = $${params.length}`);
    }

    const limit = filters?.limit ?? 50;
    const offset = filters?.offset ?? 0;

    const { rows } = await query<SitemapShard>(`
        SELECT * FROM sitemap_shards
        WHERE ${conditions.join(' AND ')}
        ORDER BY generated_at DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `, [...params, limit, offset]);

    return rows;
}

export async function getShardDetail(
    shardId: string,
    includeUrls = false
): Promise<SitemapShardDetail | null> {
    // Get shard
    const { rows: [shard] } = await query<SitemapShard>(`
        SELECT * FROM sitemap_shards WHERE id = $1
    `, [shardId]);

    if (!shard) return null;

    const detail: SitemapShardDetail = {
        ...shard,
        urls: [],
        recentDiffs: [],
        healthHistory: [],
    };

    // Get URLs if requested
    if (includeUrls) {
        const { rows: urls } = await query<SitemapUrlEntry>(`
            SELECT * FROM sitemap_url_entries
            WHERE shard_id = $1
            ORDER BY lastmod DESC NULLS LAST
            LIMIT 1000
        `, [shardId]);
        detail.urls = urls;
    }

    // Get recent diffs
    const { rows: diffs } = await query<SitemapDiff>(`
        SELECT * FROM sitemap_diffs
        WHERE shard_id = $1
        ORDER BY compared_at DESC
        LIMIT 10
    `, [shardId]);
    detail.recentDiffs = diffs;

    // Get health history
    const { rows: health } = await query<{ timestamp: string; score: number; issues: number }>(`
        SELECT recorded_at as timestamp, score, (by_health->>'warning')::int + (by_health->>'critical')::int as issues
        FROM sitemap_health_metrics
        WHERE shard_id = $1
        ORDER BY recorded_at DESC
        LIMIT 30
    `, [shardId]);
    detail.healthHistory = health;

    return detail;
}

// ============================================================================
// URL MANAGEMENT
// ============================================================================

export async function getUrlEntry(url: string): Promise<SitemapUrlEntry | null> {
    const { rows } = await query<SitemapUrlEntry>(`
        SELECT * FROM sitemap_url_entries WHERE url = $1
    `, [url]);

    return rows[0] || null;
}

export async function searchUrls(
    search: {
        shardId?: string;
        procedureSlug?: string;
        locationSlug?: string;
        minQualityScore?: number;
        maxLastmodAge?: number; // days
        healthStatus?: string;
        limit?: number;
        offset?: number;
    }
): Promise<{ urls: SitemapUrlEntry[]; total: number }> {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (search.shardId) {
        params.push(search.shardId);
        conditions.push(`shard_id = $${params.length}`);
    }
    if (search.procedureSlug) {
        params.push(search.procedureSlug);
        conditions.push(`procedure_slug = $${params.length}`);
    }
    if (search.locationSlug) {
        params.push(search.locationSlug);
        conditions.push(`location_slug = $${params.length}`);
    }
    if (search.minQualityScore !== undefined) {
        params.push(search.minQualityScore);
        conditions.push(`quality_score >= $${params.length}`);
    }
    if (search.maxLastmodAge !== undefined) {
        params.push(search.maxLastmodAge);
        conditions.push(`lastmod > NOW() - INTERVAL '$${params.length} days'`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows: urls } = await query<SitemapUrlEntry>(`
        SELECT * FROM sitemap_url_entries
        ${whereClause}
        ORDER BY lastmod DESC NULLS LAST
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `, [...params, search.limit ?? 50, search.offset ?? 0]);

    const { rows: [{ count }] } = await query<{ count: number }>(`
        SELECT COUNT(*) as count FROM sitemap_url_entries ${whereClause}
    `, params);

    return { urls, total: count };
}

// ============================================================================
// HEALTH METRICS
// ============================================================================

export async function getSitemapHealthMetrics(shardId?: string): Promise<SitemapHealthMetrics> {
    // Build query based on scope
    const shardFilter = shardId ? `WHERE shard_id = '${shardId}'` : '';

    const { rows: [metrics] } = await query<{
        total_urls: number;
        indexable_urls: number;
        healthy: number;
        warning: number;
        critical: number;
        thin_content: number;
        orphaned: number;
        canonical_conflict: number;
        stale: number;
        avg_score: number;
    }>(`
        SELECT
            COUNT(*) as total_urls,
            COUNT(*) FILTER (WHERE (index_status->>'indexable')::boolean = true) as indexable_urls,
            COUNT(*) FILTER (WHERE (health->>'overall') = 'healthy') as healthy,
            COUNT(*) FILTER (WHERE (health->>'overall') = 'warning') as warning,
            COUNT(*) FILTER (WHERE (health->>'overall') = 'critical') as critical,
            COUNT(*) FILTER (WHERE word_count < 100) as thin_content,
            COUNT(*) FILTER (WHERE id IN (SELECT url FROM sitemap_stale_detections WHERE type = 'orphan' AND resolved_at IS NULL)) as orphaned,
            COUNT(*) FILTER (WHERE (health->'checks'->>'canonicalValid')::boolean = false) as canonical_conflict,
            COUNT(*) FILTER (WHERE lastmod < NOW() - INTERVAL '90 days' OR lastmod IS NULL) as stale,
            AVG(COALESCE(quality_score, 0))::int as avg_score
        FROM sitemap_url_entries
        ${shardFilter}
    `);

    // Calculate coverage
    const coverage = metrics.total_urls > 0
        ? (metrics.indexable_urls / metrics.total_urls) * 100
        : 0;

    // Get anomalies
    const { rows: anomalies } = await query<SitemapAnomaly>(`
        SELECT * FROM sitemap_anomalies
        WHERE acknowledged_at IS NULL
        ${shardId ? 'AND $1 = ANY(shard_ids)' : ''}
        ORDER BY detected_at DESC
        LIMIT 20
    `, shardId ? [shardId] : []);

    // Determine overall health
    let overall: SitemapHealthMetrics['overall'] = 'excellent';
    if (metrics.avg_score < 30) overall = 'critical';
    else if (metrics.avg_score < 50) overall = 'poor';
    else if (metrics.avg_score < 70) overall = 'fair';
    else if (metrics.avg_score < 85) overall = 'good';

    return {
        overall,
        score: Math.round(metrics.avg_score),
        totalUrls: metrics.total_urls,
        indexableUrls: metrics.indexable_urls,
        indexedUrls: 0, // Would need external data
        coverage: Math.round(coverage),
        byHealth: {
            healthy: metrics.healthy,
            warning: metrics.warning,
            critical: metrics.critical,
            unknown: metrics.total_urls - metrics.healthy - metrics.warning - metrics.critical,
        },
        exclusions: {
            thinContent: metrics.thin_content,
            canonicalConflict: metrics.canonical_conflict,
            robotsBlocked: 0,
            orphaned: metrics.orphaned,
            lowQuality: 0,
            duplicate: 0,
            manualNoindex: 0,
        },
        crawlStats: {
            avgResponseTime: 0,
            errorRate: 0,
            redirectChains: 0,
            soft404s: 0,
        },
        freshness: {
            updated24h: 0,
            updated7d: 0,
            updated30d: 0,
            stale90d: metrics.stale,
            neverUpdated: 0,
        },
        anomalies,
    };
}

// ============================================================================
// STALE & ORPHAN DETECTION
// ============================================================================

export async function detectStaleUrls(
    options: {
        maxAgeDays?: number;
        minQualityScore?: number;
        checkOrphans?: boolean;
        autoTag?: boolean;
        dryRun?: boolean;
    }
): Promise<StaleUrlDetection[]> {
    const maxAgeDays = options.maxAgeDays ?? CONFIG.STALE_THRESHOLD_DAYS;
    const minQualityScore = options.minQualityScore ?? 40;

    const detections: StaleUrlDetection[] = [];

    // Detect stale URLs
    const { rows: staleUrls } = await query<{
        url: string;
        lastmod: string;
        quality_score: number;
    }>(`
        SELECT url, lastmod, quality_score
        FROM sitemap_url_entries
        WHERE lastmod < NOW() - INTERVAL '${maxAgeDays} days'
            OR (lastmod IS NULL AND first_seen_at < NOW() - INTERVAL '${maxAgeDays} days')
            OR quality_score < ${minQualityScore}
    `);

    for (const url of staleUrls) {
        const age = url.lastmod
            ? Math.floor((Date.now() - new Date(url.lastmod).getTime()) / (1000 * 60 * 60 * 24))
            : CONFIG.STALE_THRESHOLD_DAYS;

        const detection: StaleUrlDetection = {
            url: url.url,
            type: url.quality_score < minQualityScore ? 'thin' : 'stale',
            detectedAt: new Date().toISOString(),
            criteria: {
                lastModifiedDays: age,
                lowQualityScore: url.quality_score,
            },
            recommendation: age > 180 ? 'noindex' : 'refresh',
            autoActionable: false,
            firstDetectedAt: new Date().toISOString(),
            detectionCount: 1,
        };

        detections.push(detection);

        if (options.autoTag && !options.dryRun) {
            await storeStaleDetection(detection);
        }
    }

    // Detect orphans if requested
    if (options.checkOrphans) {
        const { rows: orphans } = await query<{ url: string }>(`
            SELECT url FROM sitemap_url_entries u
            WHERE NOT EXISTS (
                SELECT 1 FROM sitemap_url_entries other
                WHERE other.url != u.url
                    AND (other.content_description ILIKE '%' || u.url || '%'
                         OR other.content_title ILIKE '%' || u.url || '%')
            )
            LIMIT 1000
        `);

        for (const orphan of orphans) {
            detections.push({
                url: orphan.url,
                type: 'orphan',
                detectedAt: new Date().toISOString(),
                criteria: { noInternalLinks: true },
                recommendation: 'investigate',
                autoActionable: false,
                firstDetectedAt: new Date().toISOString(),
                detectionCount: 1,
            });
        }
    }

    return detections;
}

async function storeStaleDetection(detection: StaleUrlDetection): Promise<void> {
    await query(`
        INSERT INTO sitemap_stale_detections (
            url, type, detected_at, criteria, recommendation, auto_actionable,
            first_detected_at, detection_count
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (url, type) DO UPDATE SET
            detected_at = EXCLUDED.detected_at,
            criteria = EXCLUDED.criteria,
            recommendation = EXCLUDED.recommendation,
            detection_count = sitemap_stale_detections.detection_count + 1
    `, [
        detection.url,
        detection.type,
        detection.detectedAt,
        JSON.stringify(detection.criteria),
        detection.recommendation,
        detection.autoActionable,
        detection.firstDetectedAt,
        detection.detectionCount,
    ]);
}

// ============================================================================
// DIFFING
// ============================================================================

export async function generateShardDiff(shardId: string): Promise<SitemapDiff | null> {
    // Get current shard
    const { rows: [shard] } = await query<SitemapShard>(`
        SELECT * FROM sitemap_shards WHERE id = $1
    `, [shardId]);

    if (!shard || !shard.previousHash) {
        return null;
    }

    // Get previous snapshot (simplified - in production would compare actual content)
    const { rows: currentUrls } = await query<{ url: string; lastmod: string; priority: number }>(`
        SELECT url, lastmod, priority
        FROM sitemap_url_entries
        WHERE shard_id = $1
    `, [shardId]);

    // Store diff
    const diff: SitemapDiff = {
        id: crypto.randomUUID(),
        shardId,
        comparedAt: new Date().toISOString(),
        previousHash: shard.previousHash,
        currentHash: shard.contentHash,
        urls: {
            added: [],
            removed: [],
            modified: [],
            unchanged: currentUrls.length,
        },
        metricsDelta: {
            totalUrls: 0,
            indexableUrls: 0,
            excludedUrls: 0,
        },
        impact: {
            crawlBudgetImpact: 0,
            indexImpact: 0,
            seoRisk: 'low',
        },
    };

    await query(`
        INSERT INTO sitemap_diffs (
            id, shard_id, compared_at, previous_hash, current_hash,
            urls_added, urls_removed, urls_modified, urls_unchanged_count,
            metrics_delta, impact
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    `, [
        diff.id,
        diff.shardId,
        diff.comparedAt,
        diff.previousHash,
        diff.currentHash,
        JSON.stringify(diff.urls.added),
        JSON.stringify(diff.urls.removed),
        JSON.stringify(diff.urls.modified),
        diff.urls.unchanged,
        JSON.stringify(diff.metricsDelta),
        JSON.stringify(diff.impact),
    ]);

    return diff;
}

// ============================================================================
// REGENERATION
// ============================================================================

export async function createRegenerationJob(
    type: RegenerationJob['type'],
    scope: RegenerationJob['scope'],
    options: Partial<RegenerationJob['options']>,
    createdBy: number
): Promise<RegenerationJob> {
    const { rows } = await query<RegenerationJob>(`
        INSERT INTO sitemap_regeneration_jobs (
            type, scope, options, created_by
        ) VALUES ($1, $2, $3, $4)
        RETURNING *
    `, [
        type,
        JSON.stringify(scope),
        JSON.stringify(options),
        createdBy,
    ]);

    log.info('Regeneration job created', {
        jobId: rows[0].id,
        type,
        createdBy,
    });

    return rows[0];
}

export async function startRegenerationJob(jobId: string): Promise<void> {
    await query(`
        UPDATE sitemap_regeneration_jobs
        SET status = 'running', started_at = NOW()
        WHERE id = $1 AND status = 'queued'
    `, [jobId]);
}

export async function completeRegenerationJob(
    jobId: string,
    results: RegenerationJob['results']
): Promise<void> {
    await query(`
        UPDATE sitemap_regeneration_jobs
        SET status = 'completed',
            completed_at = NOW(),
            results = $2
        WHERE id = $1
    `, [jobId, JSON.stringify(results)]);
}

// ============================================================================
// SHARD BALANCING
// ============================================================================

export async function analyzeShardBalance(): Promise<ShardBalanceAnalysis> {
    const { rows: shards } = await query<{
        id: string;
        url_count: number;
        file_size_bytes: number;
        metrics: string;
    }>(`
        SELECT id, url_count, file_size_bytes, metrics
        FROM sitemap_shards
        WHERE status = 'active'
    `);

    const currentDistribution = shards.map(s => ({
        shardId: s.id,
        urlCount: s.url_count,
        sizeBytes: s.file_size_bytes,
        health: s.url_count > CONFIG.MAX_URLS_PER_SHARD * 0.9 ? 'overloaded'
            : s.url_count < CONFIG.MIN_URLS_PER_SHARD ? 'underloaded'
            : 'optimal' as 'optimal' | 'overloaded' | 'underloaded',
    }));

    const overloaded = currentDistribution.filter(d => d.health === 'overloaded');
    const underloaded = currentDistribution.filter(d => d.health === 'underloaded');

    const recommendations: ShardBalanceAnalysis['recommendations'] = [];

    for (const shard of overloaded) {
        recommendations.push({
            action: 'split',
            targetShardId: shard.shardId,
            reason: `Shard has ${shard.urlCount} URLs, exceeding recommended limit of ${CONFIG.MAX_URLS_PER_SHARD}`,
            estimatedImpact: {
                urlsMoved: Math.floor(shard.urlCount / 2),
                performanceGain: 20,
            },
        });
    }

    return {
        currentDistribution,
        recommendations,
        optimalShardCount: Math.ceil(
            currentDistribution.reduce((sum, d) => sum + d.urlCount, 0) / (CONFIG.MAX_URLS_PER_SHARD * 0.8)
        ),
        currentShardCount: shards.length,
    };
}

// ============================================================================
// DASHBOARD
// ============================================================================

export async function getDashboardSummary(): Promise<SitemapDashboardSummary> {
    const { rows: [summary] } = await query<SitemapDashboardSummary>(`
        SELECT * FROM sitemap_dashboard_summary
    `);

    return summary;
}

// ============================================================================
// ANOMALY DETECTION
// ============================================================================

export async function detectAnomalies(): Promise<SitemapAnomaly[]> {
    const anomalies: SitemapAnomaly[] = [];

    // Detect spikes in excluded URLs
    const { rows: exclusionSpikes } = await query<{
        shard_id: string;
        excluded_count: number;
    }>(`
        SELECT shard_id, COUNT(*) as excluded_count
        FROM sitemap_url_entries
        WHERE (index_status->>'indexable')::boolean = false
        GROUP BY shard_id
        HAVING COUNT(*) > 100
    `);

    for (const spike of exclusionSpikes) {
        anomalies.push({
            id: crypto.randomUUID(),
            type: 'spike',
            category: 'errors',
            severity: spike.excluded_count > 500 ? 'critical' : 'warning',
            description: `High exclusion count: ${spike.excluded_count} URLs excluded from index`,
            affectedUrls: spike.excluded_count,
            detectedAt: new Date().toISOString(),
            value: spike.excluded_count,
            baseline: 0,
            deviation: 0,
        });
    }

    // Detect freshness issues
    const { rows: staleShards } = await query<{
        shard_id: string;
        stale_count: number;
    }>(`
        SELECT shard_id, COUNT(*) as stale_count
        FROM sitemap_url_entries
        WHERE lastmod < NOW() - INTERVAL '90 days'
        GROUP BY shard_id
        HAVING COUNT(*) > 50
    `);

    for (const stale of staleShards) {
        anomalies.push({
            id: crypto.randomUUID(),
            type: 'pattern',
            category: 'freshness',
            severity: 'warning',
            description: `Stale content: ${stale.stale_count} URLs not updated in 90+ days`,
            affectedUrls: stale.stale_count,
            detectedAt: new Date().toISOString(),
            value: stale.stale_count,
            baseline: 0,
            deviation: 0,
        });
    }

    // Store anomalies
    for (const anomaly of anomalies) {
        await query(`
            INSERT INTO sitemap_anomalies (
                id, type, category, severity, description, affected_urls,
                detected_at, value, baseline, deviation
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            ON CONFLICT DO NOTHING
        `, [
            anomaly.id,
            anomaly.type,
            anomaly.category,
            anomaly.severity,
            anomaly.description,
            anomaly.affectedUrls,
            anomaly.detectedAt,
            anomaly.value,
            anomaly.baseline,
            anomaly.deviation,
        ]);
    }

    return anomalies;
}

// ============================================================================
// MAINTENANCE
// ============================================================================

export async function cleanupOldData(retentionDays = 30): Promise<{
    diffsDeleted: number;
    metricsDeleted: number;
    staleDeleted: number;
}> {
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);

    const { rowCount: diffsDeleted } = await query(`
        DELETE FROM sitemap_diffs WHERE compared_at < $1
    `, [cutoff]);

    const { rowCount: metricsDeleted } = await query(`
        DELETE FROM sitemap_health_metrics WHERE recorded_at < $1
    `, [cutoff]);

    const { rowCount: staleDeleted } = await query(`
        DELETE FROM sitemap_stale_detections
        WHERE resolved_at < $1
    `, [cutoff]);

    log.info('Sitemap cleanup completed', {
        diffsDeleted: diffsDeleted || 0,
        metricsDeleted: metricsDeleted || 0,
        staleDeleted: staleDeleted || 0,
    });

    return {
        diffsDeleted: diffsDeleted || 0,
        metricsDeleted: metricsDeleted || 0,
        staleDeleted: staleDeleted || 0,
    };
}
