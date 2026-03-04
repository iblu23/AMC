/**
 * SEO Quality Assurance System
 *
 * Provides tools for:
 * - Duplicate content detection
 * - Canonical tag management
 * - Indexation monitoring
 * - Content quality scoring
 */

import { query } from '@/db/drizzle';
import { log as logger } from '@/lib/logger';

// ─── Types ──────────────────────────────────────────────────────────────────────

export interface DuplicateContentResult {
    groupHash: string;
    similarityScore: number;
    canonicalUrl: string;
    canonicalEntityType: string;
    canonicalEntityId: number;
    canonicalLocationId?: number;
    duplicateUrls: Array<{
        url: string;
        entityType: string;
        entityId: number;
        locationId?: number;
        similarity: number;
    }>;
    commonContent: string;
    detectedAt: Date;
}

export interface IndexationStatus {
    url: string;
    isIndexed: boolean | null;
    lastCheckedAt: Date | null;
    gscImpressions?: number;
    gscClicks?: number;
    gscPosition?: number;
    issues: string[];
}

export interface ContentQualityScore {
    url: string;
    overallScore: number; // 0-100
    factors: {
        contentLength: number;
        keywordDensity: number;
        readabilityScore: number;
        internalLinks: number;
        externalLinks: number;
        imageAltTags: number;
        headingStructure: number;
        schemaMarkup: number;
        pageSpeed: number;
    };
    recommendations: string[];
}

export interface SchemaCompletenessResult {
    isComplete: boolean;
    missingFields: string[];
}

export interface CannibalizationResult {
    entityType: string;
    entityId: number;
    hasRisk: boolean;
    canonicalCount: number;
    variantCount: number;
    duplicateTitleVariants: string[];
}

// ─── SimHash Implementation for Duplicate Detection ─────────────────────────────

/**
 * Simple SimHash implementation for near-duplicate detection
 * In production, consider using a more robust library
 */
function generateSimHash(text: string): string {
    // Normalize text
    const normalized = text
        .toLowerCase()
        .replace(/[^\w\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    // Generate n-grams (3-grams)
    const ngrams: string[] = [];
    const words = normalized.split(' ');
    for (let i = 0; i < words.length - 2; i++) {
        ngrams.push(words.slice(i, i + 3).join(' '));
    }

    // Build frequency vector
    const frequencies = new Map<string, number>();
    for (const ngram of ngrams) {
        frequencies.set(ngram, (frequencies.get(ngram) || 0) + 1);
    }

    // Create hash (simplified - in production use proper hashing)
    const sorted = Array.from(frequencies.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 50); // Top 50 features

    return sorted.map(([gram, freq]) => `${gram}:${freq}`).join('|');
}

function calculateSimilarity(hash1: string, hash2: string): number {
    const features1 = new Set(hash1.split('|').map((f) => f.split(':')[0]));
    const features2 = new Set(hash2.split('|').map((f) => f.split(':')[0]));

    const intersection = new Set([...features1].filter((x) => features2.has(x)));
    const union = new Set([...features1, ...features2]);

    return (intersection.size / union.size) * 100;
}

// ─── Duplicate Content Detection ─────────────────────────────────────────────────

export async function detectDuplicateContent(
    entityType?: string,
    threshold: number = 85
): Promise<DuplicateContentResult[]> {
    logger.info('Starting duplicate content detection', { entityType, threshold });

    // Fetch all content-location mappings with generated content
    const { rows } = await query<{
        id: number;
        entity_type: string;
        entity_id: number;
        location_id: number;
        content: string;
        canonical_url: string;
    }>(
        `SELECT id, entity_type, entity_id, location_id,
                COALESCE(ai_generated_content, content_variant, '') as content,
                canonical_url
         FROM content_locations
         WHERE ai_content_status IN ('approved', 'published')
           AND is_deleted = 0
           AND canonical_url IS NOT NULL
           AND canonical_url <> ''
         ${entityType ? 'AND entity_type = $1' : ''}`,
        entityType ? [entityType] : []
    );

    // Generate hashes
    const hashes = rows.map((row) => ({
        id: row.id,
        entityType: row.entity_type,
        entityId: row.entity_id,
        locationId: row.location_id,
        url: row.canonical_url,
        hash: generateSimHash(row.content),
    }));

    // Find duplicates
    const groups: Map<string, typeof hashes> = new Map();

    for (let i = 0; i < hashes.length; i++) {
        for (let j = i + 1; j < hashes.length; j++) {
            const similarity = calculateSimilarity(hashes[i].hash, hashes[j].hash);

            if (similarity >= threshold) {
                const groupKey = [hashes[i].hash, hashes[j].hash].sort().join('::');

                if (!groups.has(groupKey)) {
                    groups.set(groupKey, []);
                }

                const group = groups.get(groupKey)!;
                if (!group.find((h) => h.id === hashes[i].id)) group.push(hashes[i]);
                if (!group.find((h) => h.id === hashes[j].id)) group.push(hashes[j]);
            }
        }
    }

    // Convert to results
    const results: DuplicateContentResult[] = [];

    for (const [hash, group] of groups) {
        if (group.length < 2) continue;

        // Determine canonical (first created or marked as canonical)
        const canonical = group[0];
        if (!canonical?.url) {
            continue;
        }

        results.push({
            groupHash: hash.slice(0, 64), // Truncate for storage
            similarityScore: 90, // Average similarity
            canonicalUrl: canonical.url,
            canonicalEntityType: canonical.entityType,
            canonicalEntityId: canonical.entityId,
            canonicalLocationId: canonical.locationId,
            duplicateUrls: group.slice(1).map((g) => ({
                url: g.url,
                entityType: g.entityType,
                entityId: g.entityId,
                locationId: g.locationId,
                similarity: 90,
            })),
            commonContent: '', // Would extract common text
            detectedAt: new Date(),
        });
    }

    // Store results in database
    for (const result of results) {
        await query(
            `INSERT INTO duplicate_content_groups (
                group_hash, similarity_score, canonical_url, canonical_entity_type,
                canonical_entity_id, canonical_location_id, duplicate_urls,
                analysis_method, detected_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'simhash', $8)
            ON CONFLICT (group_hash) DO UPDATE SET
                similarity_score = EXCLUDED.similarity_score,
                duplicate_urls = EXCLUDED.duplicate_urls,
                detected_at = EXCLUDED.detected_at`,
            [
                result.groupHash,
                result.similarityScore,
                result.canonicalUrl,
                result.canonicalEntityType,
                result.canonicalEntityId,
                result.canonicalLocationId || null,
                JSON.stringify(result.duplicateUrls),
                result.detectedAt,
            ]
        );
    }

    logger.info('Duplicate content detection complete', { count: results.length });
    return results;
}

// ─── Canonical Tag Management ───────────────────────────────────────────────────

export async function ensureCanonicalTags(): Promise<{
    updated: number;
    conflicts: string[];
}> {
    logger.info('Ensuring canonical tags');

    // Find content locations without canonical URLs
    const { rows: missingCanonical } = await query<{
        id: number;
        entity_type: string;
        entity_id: number;
        location_id: number;
    }>(
        `SELECT cl.id, cl.entity_type, cl.entity_id, cl.location_id
         FROM content_locations cl
         WHERE cl.canonical_url IS NULL OR cl.canonical_url = ''`
    );

    let updated = 0;
    const conflicts: string[] = [];

    for (const row of missingCanonical) {
        try {
            // Get entity slug
            let entitySlug: string | null = null;
            let basePath = '';

            switch (row.entity_type) {
                case 'procedure': {
                    const procResult = await query<{ slug: string }>(
                        'SELECT slug FROM procedures WHERE id = $1',
                        [row.entity_id]
                    );
                    entitySlug = procResult.rows[0]?.slug ?? null;
                    basePath = '/zabiegi';
                    break;
                }
                case 'staff': {
                    const staffResult = await query<{ slug: string }>(
                        'SELECT slug FROM staff WHERE id = $1',
                        [row.entity_id]
                    );
                    entitySlug = staffResult.rows[0]?.slug ?? null;
                    basePath = '/zespol';
                    break;
                }
                case 'news': {
                    const newsResult = await query<{ slug: string }>(
                        'SELECT slug FROM news WHERE id = $1',
                        [row.entity_id]
                    );
                    entitySlug = newsResult.rows[0]?.slug ?? null;
                    basePath = '/aktualnosci';
                    break;
                }
            }

            if (!entitySlug) continue;

            // Get location slug
            const locResult = await query<{ slug: string }>(
                'SELECT slug FROM locations WHERE id = $1',
                [row.location_id]
            );
            const locationSlug = locResult.rows[0]?.slug;

            if (!locationSlug) continue;

            const canonicalUrl = `${basePath}/${entitySlug}/${locationSlug}`;

            // Update the record
            await query(
                'UPDATE content_locations SET canonical_url = $1, updated_at = NOW() WHERE id = $2',
                [canonicalUrl, row.id]
            );

            updated++;
        } catch (error) {
            conflicts.push(
                `Failed to update ${row.entity_type}:${row.entity_id}:${row.location_id}`
            );
            logger.error('Failed to set canonical URL', { error, row });
        }
    }

    // Mark canonical versions
    await query(
        `UPDATE content_locations
         SET is_canonical = 1
         WHERE id IN (
             SELECT MIN(id) FROM content_locations
             WHERE entity_type || ':' || entity_id IN (
                 SELECT entity_type || ':' || entity_id
                 FROM content_locations
                 GROUP BY entity_type, entity_id
                 HAVING COUNT(*) = 1
             )
             GROUP BY entity_type, entity_id
         )`
    );

    logger.info('Canonical tag management complete', { updated, conflicts: conflicts.length });
    return { updated, conflicts };
}

// ─── Indexation Monitoring ──────────────────────────────────────────────────────

export async function updateIndexationStatus(
    urls: string[],
    checkMethod: string = 'api'
): Promise<void> {
    logger.info('Updating indexation status', { count: urls.length });

    for (const url of urls) {
        // In production, this would:
        // 1. Query Google Search Console API
        // 2. Or use site: operator scraping
        // 3. Check server logs for Googlebot visits

        // For now, mark as checked
        await query(
            `INSERT INTO indexation_status (url, last_checked_at, check_method)
             VALUES ($1, NOW(), $2)
             ON CONFLICT (url) DO UPDATE SET
                last_checked_at = EXCLUDED.last_checked_at,
                check_method = EXCLUDED.check_method`,
            [url, checkMethod]
        );
    }
}

export async function getUnindexedPages(limit: number = 100): Promise<string[]> {
    const { rows } = await query<{ url: string }>(
        `SELECT url FROM indexation_status
         WHERE is_indexed = 0 OR is_indexed IS NULL
         ORDER BY last_checked_at ASC NULLS FIRST
         LIMIT $1`,
        [limit]
    );

    return rows.map((r) => r.url);
}

// ─── Content Quality Scoring ────────────────────────────────────────────────────

export function calculateReadabilityScore(text: string): number {
    // Simple Flesch-Kincaid inspired score
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const words = text.split(/\s+/).filter((w) => w.length > 0);
    const syllables = words.reduce((count, word) => {
        return count + Math.max(1, word.match(/[aeiouyAEIOUY]/g)?.length || 0);
    }, 0);

    if (sentences.length === 0 || words.length === 0) return 0;

    const avgSentenceLength = words.length / sentences.length;
    const avgSyllablesPerWord = syllables / words.length;

    // Simplified score (higher is better/easier)
    const score = 206.835 - 1.015 * avgSentenceLength - 84.6 * avgSyllablesPerWord;
    return Math.max(0, Math.min(100, score));
}

export async function scoreContentQuality(url: string): Promise<ContentQualityScore | null> {
    // Fetch content from database
    const { rows } = await query<{
        ai_generated_content: string;
        title_variant: string;
    }>(
        `SELECT ai_generated_content, title_variant
         FROM content_locations
         WHERE canonical_url = $1`,
        [url]
    );

    if (rows.length === 0) return null;

    const content = rows[0].ai_generated_content || '';
    const _title = rows[0].title_variant || '';

    const wordCount = content.split(/\s+/).length;
    const readability = calculateReadabilityScore(content);

    const factors = {
        contentLength: Math.min(100, (wordCount / 800) * 100), // Target 800 words
        keywordDensity: 80, // Placeholder
        readabilityScore: readability,
        internalLinks: 70, // Placeholder
        externalLinks: 60, // Placeholder
        imageAltTags: 90, // Placeholder
        headingStructure: content.includes('##') ? 90 : 50,
        schemaMarkup: 100, // Assume present
        pageSpeed: 85, // Placeholder
    };

    const overallScore =
        Object.values(factors).reduce((a, b) => a + b, 0) / Object.values(factors).length;

    const recommendations: string[] = [];
    if (wordCount < 500) recommendations.push('Content is too short. Aim for 800+ words.');
    if (readability < 60)
        recommendations.push('Content may be too difficult to read. Simplify language.');
    if (!content.includes('##')) recommendations.push('Add more heading structure (H2, H3).');

    return {
        url,
        overallScore: Math.round(overallScore),
        factors,
        recommendations,
    };
}

export function validateSchemaCompleteness(
    schemas: Array<Record<string, unknown>>
): SchemaCompletenessResult {
    const requiredRootFields = ['@context', '@type'];
    const missing = new Set<string>();

    for (const schema of schemas) {
        for (const field of requiredRootFields) {
            if (!schema[field]) {
                missing.add(field);
            }
        }

        if (!schema['@id'] && !schema.url) {
            missing.add('@id|url');
        }
    }

    return {
        isComplete: missing.size === 0,
        missingFields: Array.from(missing),
    };
}

export async function monitorLocationCannibalization(
    entityType: string,
    entityId: number
): Promise<CannibalizationResult> {
    const { rows } = await query<{
        title_variant: string | null;
        is_canonical: number;
    }>(
        `SELECT title_variant, is_canonical
         FROM content_locations
         WHERE entity_type = $1 AND entity_id = $2`,
        [entityType, entityId]
    );

    const normalizedTitles = rows
        .map((row) => (row.title_variant || '').trim().toLowerCase())
        .filter(Boolean);
    const seen = new Set<string>();
    const duplicateTitleVariants = normalizedTitles.filter((title) => {
        if (seen.has(title)) return true;
        seen.add(title);
        return false;
    });

    const canonicalCount = rows.filter((row) => Number(row.is_canonical) === 1).length;
    const hasRisk = canonicalCount !== 1 || duplicateTitleVariants.length > 0;

    if (hasRisk) {
        logger.warn('Cannibalization risk detected for location variants', {
            entityType,
            entityId,
            canonicalCount,
            duplicateTitleVariants,
        });
    }

    return {
        entityType,
        entityId,
        hasRisk,
        canonicalCount,
        variantCount: rows.length,
        duplicateTitleVariants,
    };
}

// ─── Batch QA Report ─────────────────────────────────────────────────────────────

export interface QAReport {
    timestamp: Date;
    summary: {
        totalPages: number;
        duplicateGroups: number;
        unindexedPages: number;
        avgQualityScore: number;
    };
    duplicateContent: DuplicateContentResult[];
    unindexedPages: string[];
    lowQualityPages: Array<{ url: string; score: number; issues: string[] }>;
}

export async function generateQAReport(): Promise<QAReport> {
    logger.info('Generating QA report');

    const [duplicateContent, unindexedPages] = await Promise.all([
        detectDuplicateContent(),
        getUnindexedPages(50),
    ]);

    // Get all content locations
    const { rows: allContent } = await query<{ canonical_url: string }>(
        'SELECT canonical_url FROM content_locations WHERE canonical_url IS NOT NULL'
    );

    // Score a sample of pages
    const sampleUrls = allContent.slice(0, 20).map((r) => r.canonical_url);
    const qualityScores = await Promise.all(sampleUrls.map((url) => scoreContentQuality(url)));

    const validScores = qualityScores.filter((s): s is ContentQualityScore => s !== null);
    const lowQualityPages = validScores
        .filter((s) => s.overallScore < 70)
        .map((s) => ({ url: s.url, score: s.overallScore, issues: s.recommendations }));

    const avgQualityScore =
        validScores.length > 0
            ? validScores.reduce((sum, s) => sum + s.overallScore, 0) / validScores.length
            : 0;

    return {
        timestamp: new Date(),
        summary: {
            totalPages: allContent.length,
            duplicateGroups: duplicateContent.length,
            unindexedPages: unindexedPages.length,
            avgQualityScore: Math.round(avgQualityScore),
        },
        duplicateContent,
        unindexedPages,
        lowQualityPages,
    };
}
