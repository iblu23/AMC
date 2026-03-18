/**
 * Content-Location Intersection API
 *
 * Manages the relationship between content (procedures, staff, news, etc.)
 * and geographic locations for location-based SEO landing pages.
 *
 * @path /api/content-locations
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { query } from '@/db/drizzle';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { withErrorHandling } from '../../../../lib/withErrorHandling';
import { log as logger } from '../../../../lib/logger';
import { revalidatePath } from 'next/cache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Types
interface ContentLocationRow {
    id: number;
    entity_type: string;
    entity_id: number;
    location_id: number;
    title_variant: string | null;
    description_variant: string | null;
    content_variant: string | null;
    ai_generated_content: string | null;
    ai_content_status: string;
    ai_generated_at: Date | null;
    ai_reviewed_at: Date | null;
    ai_reviewed_by: number | null;
    local_testimonial_ids: unknown;
    canonical_url: string | null;
    is_canonical: number;
    hreflang_overrides: unknown;
    schema_markup: unknown;
    // Open Graph
    og_title: string | null;
    og_description: string | null;
    og_image_url: string | null;
    og_image_alt: string | null;
    // Twitter Card
    twitter_title: string | null;
    twitter_description: string | null;
    twitter_image_url: string | null;
    // Additional SEO
    focus_keywords: string | null;
    robots_directives: string | null;
    h1_override: string | null;
    image_alt: string | null;
    is_published: boolean | number;
    is_deleted: boolean | number;
    page_views: number;
    last_viewed_at: Date | null;
    created_at: Date;
    updated_at: Date;
    // Joined fields
    location_name?: string;
    location_slug?: string;
    location_country?: string;
}

const CONTENT_ENTITY_TYPES = ['procedure', 'staff', 'news', 'patient_content', 'service'] as const;

const createContentLocationSchema = z
    .object({
        entityType: z.enum(CONTENT_ENTITY_TYPES),
        entityId: z.coerce.number().int().positive(),
        locationId: z.coerce.number().int().positive(),
        titleVariant: z.string().trim().max(300).optional(),
        descriptionVariant: z.string().trim().max(500).optional(),
        contentVariant: z.string().trim().max(20_000).optional(),
        canonicalUrl: z
            .string()
            .trim()
            .max(2_048)
            .refine(
                (value) =>
                    value.startsWith('/') ||
                    value.startsWith('http://') ||
                    value.startsWith('https://'),
                { message: 'canonicalUrl must be an absolute URL or root-relative path' }
            )
            .optional(),
        isCanonical: z.boolean().optional(),
    })
    .strict();

// GET /api/content-locations - List content-location mappings
export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const { searchParams } = new URL(request.url);
        const entityType = searchParams.get('entityType');
        const entityId = searchParams.get('entityId');
        const locationId = searchParams.get('locationId');
        const locationSlug = searchParams.get('locationSlug');
        const aiStatus = searchParams.get('aiStatus');
        const search = searchParams.get('search');
        const showDeleted = searchParams.get('showDeleted') === 'true';
        const publishedFilter = searchParams.get('published'); // 'true' | 'false' | null
        const limit = Math.min(parseInt(searchParams.get('limit') ?? '100'), 500);
        const offset = parseInt(searchParams.get('offset') ?? '0');

        let sql = `
                SELECT
                    cl.*,
                    l.name as location_name,
                    l.slug as location_slug,
                    l.country as location_country,
                    COALESCE(p.name, s.name, n.title, pc.title) AS entity_name,
                    COALESCE(p.slug, s.slug, n.slug, pc.slug) AS entity_slug
                FROM content_locations cl
                JOIN locations l ON l.id = cl.location_id
                LEFT JOIN procedures p ON cl.entity_type = 'procedure' AND p.id = cl.entity_id
                LEFT JOIN staff s ON cl.entity_type = 'staff' AND s.id = cl.entity_id
                LEFT JOIN news n ON cl.entity_type = 'news' AND n.id = cl.entity_id
                LEFT JOIN patient_content pc ON cl.entity_type = 'patient_content' AND pc.id = cl.entity_id
                WHERE 1=1
            `;
        const params: (string | number)[] = [];
        let paramIndex = 1;

        // Soft-delete filter
        if (showDeleted) {
            sql += ' AND cl.is_deleted = 1';
        } else {
            sql += ' AND cl.is_deleted = 0';
        }

        // Published filter
        if (publishedFilter === 'true') {
            sql += ' AND cl.is_published = 1';
        } else if (publishedFilter === 'false') {
            sql += ' AND cl.is_published = 0';
        }

        if (entityType) {
            sql += ` AND cl.entity_type = $${paramIndex++}`;
            params.push(entityType);
        }

        if (entityId) {
            sql += ` AND cl.entity_id = $${paramIndex++}`;
            params.push(parseInt(entityId));
        }

        if (locationId) {
            sql += ` AND cl.location_id = $${paramIndex++}`;
            params.push(parseInt(locationId));
        }

        if (locationSlug) {
            sql += ` AND l.slug = $${paramIndex++}`;
            params.push(locationSlug);
        }

        if (aiStatus) {
            sql += ` AND cl.ai_content_status = $${paramIndex++}`;
            params.push(aiStatus);
        }

        if (search) {
            sql += ` AND (
                cl.title_variant ILIKE $${paramIndex} OR
                cl.description_variant ILIKE $${paramIndex} OR
                l.name ILIKE $${paramIndex} OR
                COALESCE(p.name, s.name, n.title, pc.title) ILIKE $${paramIndex}
            )`;
            params.push(`%${search}%`);
            paramIndex++;
        }

        // Count query (same filters, no limit/offset)
        const countSql = sql.replace(
            /SELECT[\s\S]+?FROM content_locations/,
            'SELECT COUNT(*) AS total FROM content_locations'
        );
        const { rows: countRows } = await query<{ total: string }>(countSql, params);
        const total = parseInt(countRows[0]?.total ?? '0', 10);

        sql += ' ORDER BY cl.updated_at DESC';
        sql += ` LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
        params.push(limit, offset);

        const { rows } = await query<
            ContentLocationRow & { entity_name?: string; entity_slug?: string }
        >(sql, params);

        const mappings = rows.map((row) => ({
            id: row.id,
            entityType: row.entity_type,
            entityId: row.entity_id,
            locationId: row.location_id,
            location: row.location_name
                ? {
                      name: row.location_name,
                      slug: row.location_slug,
                      country: row.location_country,
                  }
                : null,
            titleVariant: row.title_variant,
            descriptionVariant: row.description_variant,
            contentVariant: row.content_variant,
            aiGeneratedContent: row.ai_generated_content,
            aiContentStatus: row.ai_content_status,
            aiGeneratedAt: row.ai_generated_at,
            aiReviewedAt: row.ai_reviewed_at,
            aiReviewedBy: row.ai_reviewed_by,
            localTestimonialIds: row.local_testimonial_ids,
            canonicalUrl: row.canonical_url,
            isCanonical: Boolean(row.is_canonical),
            hreflangOverrides: row.hreflang_overrides,
            pageViews: row.page_views,
            lastViewedAt: row.last_viewed_at,
            isPublished: Boolean(row.is_published),
            isDeleted: Boolean(row.is_deleted),
            schemaMarkup: row.schema_markup,
            // Open Graph
            ogTitle: row.og_title,
            ogDescription: row.og_description,
            ogImageUrl: row.og_image_url,
            ogImageAlt: row.og_image_alt,
            // Twitter Card
            twitterTitle: row.twitter_title,
            twitterDescription: row.twitter_description,
            twitterImageUrl: row.twitter_image_url,
            // Additional SEO
            focusKeywords: row.focus_keywords,
            robotsDirectives: row.robots_directives,
            h1Override: row.h1_override,
            imageAlt: row.image_alt,
            entity: row.entity_name ? { name: row.entity_name, slug: row.entity_slug } : null,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));

        return NextResponse.json({
            success: true,
            data: mappings,
            meta: { limit, offset, count: mappings.length, total },
        });
    },
    { route: '/api/content-locations' }
);

// POST /api/content-locations - Create new content-location mapping
export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const json = await request.json().catch(() => null);
        const parsed = createContentLocationSchema.safeParse(json);

        if (!parsed.success) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid content-location payload',
                },
                { status: 400 }
            );
        }

        const body = parsed.data;

        // Check for duplicate mapping
        const existing = await query<ContentLocationRow>(
            'SELECT id FROM content_locations WHERE entity_type = $1 AND entity_id = $2 AND location_id = $3',
            [body.entityType, body.entityId, body.locationId]
        );

        if (existing.rows.length > 0) {
            return NextResponse.json(
                { success: false, error: 'Content-location mapping already exists' },
                { status: 409 }
            );
        }

        // Get location slug for canonical URL
        const locationResult = await query<{ slug: string }>(
            'SELECT slug FROM locations WHERE id = $1',
            [body.locationId]
        );

        const locationSlug = locationResult.rows[0]?.slug;
        if (!locationSlug) {
            return NextResponse.json(
                { success: false, error: 'Location not found' },
                { status: 404 }
            );
        }

        // Generate canonical URL if not provided
        let canonicalUrl = body.canonicalUrl;
        if (!canonicalUrl && locationSlug) {
            // Fetch entity slug based on type
            let entitySlug: string | null = null;
            if (body.entityType === 'procedure') {
                const result = await query<{ slug: string }>(
                    'SELECT slug FROM procedures WHERE id = $1',
                    [body.entityId]
                );
                entitySlug = result.rows[0]?.slug ?? null;
                if (entitySlug) {
                    canonicalUrl = `/zabiegi/${entitySlug}/${locationSlug}`;
                }
            } else if (body.entityType === 'staff') {
                const result = await query<{ slug: string }>(
                    'SELECT slug FROM staff WHERE id = $1',
                    [body.entityId]
                );
                entitySlug = result.rows[0]?.slug ?? null;
                if (entitySlug) {
                    canonicalUrl = `/zespol/${entitySlug}/${locationSlug}`;
                }
            } else if (body.entityType === 'news') {
                const result = await query<{ slug: string }>(
                    'SELECT slug FROM news WHERE id = $1',
                    [body.entityId]
                );
                entitySlug = result.rows[0]?.slug ?? null;
                if (entitySlug) {
                    canonicalUrl = `/aktualnosci/${entitySlug}/${locationSlug}`;
                }
            }
        }

        const { rows } = await query<ContentLocationRow>(
            `INSERT INTO content_locations (
                    entity_type, entity_id, location_id, title_variant,
                    description_variant, content_variant, canonical_url, is_canonical
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                RETURNING *`,
            [
                body.entityType,
                body.entityId,
                body.locationId,
                body.titleVariant ?? null,
                body.descriptionVariant ?? null,
                body.contentVariant ?? null,
                canonicalUrl ?? null,
                (body.isCanonical ?? false) ? 1 : 0,
            ]
        );

        const row = rows[0];
        logger.info('Created content-location mapping', {
            mappingId: row.id,
            entityType: row.entity_type,
            entityId: row.entity_id,
            locationId: row.location_id,
        });

        // Revalidate sitemap
        revalidatePath('/sitemap.xml');

        return NextResponse.json(
            {
                success: true,
                data: {
                    id: row.id,
                    entityType: row.entity_type,
                    entityId: row.entity_id,
                    locationId: row.location_id,
                    canonicalUrl: row.canonical_url,
                    isCanonical: Boolean(row.is_canonical),
                    createdAt: row.created_at,
                },
            },
            { status: 201 }
        );
    },
    { route: '/api/content-locations' }
);
