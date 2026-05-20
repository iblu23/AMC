import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { query } from '@/db/drizzle';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ContentLocationDetailRow {
    id: number;
    entity_type: string;
    entity_id: number;
    location_id: number;
    title_variant: string | null;
    description_variant: string | null;
    content_variant: string | null;
    ai_generated_content: string | null;
    ai_content_status: string;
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
    is_published: number;
    published_at: string | null;
    is_deleted: number;
    deleted_at: string | null;
    page_views: number;
    last_viewed_at: string | null;
    last_edited_by: number | null;
    created_at: string;
    updated_at: string;
    location_name: string;
    location_slug: string;
    location_country: string;
    entity_name: string | null;
    entity_slug: string | null;
}

function formatRow(row: ContentLocationDetailRow) {
    return {
        id: row.id,
        entityType: row.entity_type,
        entityId: row.entity_id,
        locationId: row.location_id,
        titleVariant: row.title_variant,
        descriptionVariant: row.description_variant,
        contentVariant: row.content_variant,
        aiGeneratedContent: row.ai_generated_content,
        aiContentStatus: row.ai_content_status,
        canonicalUrl: row.canonical_url,
        isCanonical: Boolean(row.is_canonical),
        hreflangOverrides: row.hreflang_overrides,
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
        isPublished: Boolean(row.is_published),
        publishedAt: row.published_at,
        isDeleted: Boolean(row.is_deleted),
        deletedAt: row.deleted_at,
        pageViews: row.page_views,
        lastViewedAt: row.last_viewed_at,
        lastEditedBy: row.last_edited_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        location: {
            name: row.location_name,
            slug: row.location_slug,
            country: row.location_country,
        },
        entity: {
            name: row.entity_name,
            slug: row.entity_slug,
        },
    };
}

async function GETHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const numericId = parseInt(id, 10);
    if (!Number.isFinite(numericId)) {
        return NextResponse.json(
            { success: false, error: 'Invalid ID' },
            { status: 400, headers: { 'x-request-id': requestId } }
        );
    }

    const { rows } = await query<ContentLocationDetailRow>(
        `SELECT cl.*,
                l.name AS location_name, l.slug AS location_slug, l.country AS location_country,
                COALESCE(p.name, s.name, n.title, pc.title) AS entity_name,
                COALESCE(p.slug, s.slug, n.slug, pc.slug) AS entity_slug
         FROM content_locations cl
         JOIN locations l ON l.id = cl.location_id
         LEFT JOIN procedures p ON cl.entity_type = 'procedure' AND p.id = cl.entity_id
         LEFT JOIN staff s ON cl.entity_type = 'staff' AND s.id = cl.entity_id
         LEFT JOIN news n ON cl.entity_type = 'news' AND n.id = cl.entity_id
         LEFT JOIN patient_content pc ON cl.entity_type = 'patient_content' AND pc.id = cl.entity_id
         WHERE cl.id = $1`,
        [numericId]
    );

    if (!rows[0]) {
        return NextResponse.json(
            { success: false, error: 'Not found' },
            { status: 404, headers: { 'x-request-id': requestId } }
        );
    }

    return NextResponse.json(
        { success: true, data: formatRow(rows[0]) },
        { headers: { 'x-request-id': requestId } }
    );
}

export const GET = withErrorHandling(GETHandler, { route: '/api/content-locations/[id]' });

interface UpdateBody {
    titleVariant?: string;
    descriptionVariant?: string;
    contentVariant?: string;
    aiGeneratedContent?: string;
    canonicalUrl?: string;
    isCanonical?: boolean;
    isPublished?: boolean;
    schemaMarkup?: unknown;
    hreflangOverrides?: unknown;
    // Open Graph
    ogTitle?: string;
    ogDescription?: string;
    ogImageUrl?: string;
    ogImageAlt?: string;
    // Twitter Card
    twitterTitle?: string;
    twitterDescription?: string;
    twitterImageUrl?: string;
    // Additional SEO
    focusKeywords?: string;
    robotsDirectives?: string;
    h1Override?: string;
    imageAlt?: string;
    changeSummary?: string;
}

async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const numericId = parseInt(id, 10);
    if (!Number.isFinite(numericId)) {
        return NextResponse.json(
            { success: false, error: 'Invalid ID' },
            { status: 400, headers: { 'x-request-id': requestId } }
        );
    }

    const body: UpdateBody = await request.json();

    // Verify exists
    const existing = await query<{ id: number; is_deleted: number }>(
        'SELECT id, is_deleted FROM content_locations WHERE id = $1',
        [numericId]
    );
    if (!existing.rows[0]) {
        return NextResponse.json(
            { success: false, error: 'Not found' },
            { status: 404, headers: { 'x-request-id': requestId } }
        );
    }
    if (existing.rows[0].is_deleted === 1) {
        return NextResponse.json(
            { success: false, error: 'Cannot edit a deleted item. Restore it first.' },
            { status: 409, headers: { 'x-request-id': requestId } }
        );
    }

    // Create revision before update
    const { rows: revRows } = await query<{ max_rev: number }>(
        'SELECT COALESCE(MAX(revision_number), 0) AS max_rev FROM content_location_revisions WHERE content_location_id = $1',
        [numericId]
    );
    const nextRevision = (revRows[0]?.max_rev ?? 0) + 1;

    // Snapshot current state
    const { rows: currentRows } = await query<{
        title_variant: string | null;
        description_variant: string | null;
        content_variant: string | null;
        ai_generated_content: string | null;
        canonical_url: string | null;
        schema_markup: unknown;
        hreflang_overrides: unknown;
        is_canonical: number;
        is_published: number;
    }>(
        `SELECT title_variant, description_variant, content_variant, ai_generated_content,
                canonical_url, schema_markup, hreflang_overrides, is_canonical, is_published
         FROM content_locations WHERE id = $1`,
        [numericId]
    );
    const current = currentRows[0];

    await query(
        `INSERT INTO content_location_revisions
            (content_location_id, revision_number, title_variant, description_variant,
             content_variant, ai_generated_content, canonical_url, schema_markup,
             hreflang_overrides, is_canonical, is_published, changed_by, changed_by_email, change_summary)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
            numericId,
            nextRevision,
            current?.title_variant ?? null,
            current?.description_variant ?? null,
            current?.content_variant ?? null,
            current?.ai_generated_content ?? null,
            current?.canonical_url ?? null,
            current?.schema_markup ? JSON.stringify(current.schema_markup) : null,
            current?.hreflang_overrides ? JSON.stringify(current.hreflang_overrides) : null,
            current?.is_canonical ?? 0,
            current?.is_published ?? 1,
            auth.user.id,
            auth.user.email,
            body.changeSummary ?? null,
        ]
    );

    // Build dynamic update
    const sets: string[] = ['updated_at = NOW()', `last_edited_by = ${auth.user.id}`];
    const values: unknown[] = [];
    let paramIdx = 1;

    if (body.titleVariant !== undefined) {
        sets.push(`title_variant = $${paramIdx++}`);
        values.push(body.titleVariant);
    }
    if (body.descriptionVariant !== undefined) {
        sets.push(`description_variant = $${paramIdx++}`);
        values.push(body.descriptionVariant);
    }
    if (body.contentVariant !== undefined) {
        sets.push(`content_variant = $${paramIdx++}`);
        values.push(body.contentVariant);
    }
    if (body.aiGeneratedContent !== undefined) {
        sets.push(`ai_generated_content = $${paramIdx++}`);
        values.push(body.aiGeneratedContent);
    }
    if (body.canonicalUrl !== undefined) {
        sets.push(`canonical_url = $${paramIdx++}`);
        values.push(body.canonicalUrl);
    }
    if (body.isCanonical !== undefined) {
        sets.push(`is_canonical = $${paramIdx++}`);
        values.push(body.isCanonical ? 1 : 0);
    }
    if (body.isPublished !== undefined) {
        sets.push(`is_published = $${paramIdx++}`);
        values.push(body.isPublished ? 1 : 0);
        if (body.isPublished) {
            sets.push('published_at = NOW()');
            sets.push(`published_by = ${auth.user.id}`);
        }
    }
    if (body.schemaMarkup !== undefined) {
        sets.push(`schema_markup = $${paramIdx++}`);
        values.push(JSON.stringify(body.schemaMarkup));
    }
    if (body.hreflangOverrides !== undefined) {
        sets.push(`hreflang_overrides = $${paramIdx++}`);
        values.push(JSON.stringify(body.hreflangOverrides));
    }
    // Open Graph fields
    if (body.ogTitle !== undefined) {
        sets.push(`og_title = $${paramIdx++}`);
        values.push(body.ogTitle);
    }
    if (body.ogDescription !== undefined) {
        sets.push(`og_description = $${paramIdx++}`);
        values.push(body.ogDescription);
    }
    if (body.ogImageUrl !== undefined) {
        sets.push(`og_image_url = $${paramIdx++}`);
        values.push(body.ogImageUrl);
    }
    if (body.ogImageAlt !== undefined) {
        sets.push(`og_image_alt = $${paramIdx++}`);
        values.push(body.ogImageAlt);
    }
    // Twitter Card fields
    if (body.twitterTitle !== undefined) {
        sets.push(`twitter_title = $${paramIdx++}`);
        values.push(body.twitterTitle);
    }
    if (body.twitterDescription !== undefined) {
        sets.push(`twitter_description = $${paramIdx++}`);
        values.push(body.twitterDescription);
    }
    if (body.twitterImageUrl !== undefined) {
        sets.push(`twitter_image_url = $${paramIdx++}`);
        values.push(body.twitterImageUrl);
    }
    // Additional SEO fields
    if (body.focusKeywords !== undefined) {
        sets.push(`focus_keywords = $${paramIdx++}`);
        values.push(body.focusKeywords);
    }
    if (body.robotsDirectives !== undefined) {
        sets.push(`robots_directives = $${paramIdx++}`);
        values.push(body.robotsDirectives);
    }
    if (body.h1Override !== undefined) {
        sets.push(`h1_override = $${paramIdx++}`);
        values.push(body.h1Override);
    }
    if (body.imageAlt !== undefined) {
        sets.push(`image_alt = $${paramIdx++}`);
        values.push(body.imageAlt);
    }

    values.push(numericId);

    await query(`UPDATE content_locations SET ${sets.join(', ')} WHERE id = $${paramIdx}`, values);

    // AMC 21-System: SEO Intelligence (System 9) + Performance (System 10)
    // Revalidate sitemap and page cache when indexability-critical fields change
    const criticalFieldsChanged =
        body.robotsDirectives !== undefined ||
        body.canonicalUrl !== undefined ||
        body.isPublished !== undefined ||
        body.isCanonical !== undefined ||
        body.aiGeneratedContent !== undefined ||
        body.contentVariant !== undefined;

    if (criticalFieldsChanged) {
        // Revalidate sitemap tags to regenerate with updated indexability
        revalidateTag('local-seo-sitemap', { expire: 0 });
        revalidateTag('sitemap', { expire: 0 });
        revalidateTag('procedures', { expire: 0 });
        revalidateTag('locations', { expire: 0 });

        // Get procedure and location slugs for path revalidation
        const { rows: slugRows } = await query<{ procedure_slug: string; location_slug: string }>(
            `SELECT p.slug AS procedure_slug, l.slug AS location_slug
             FROM content_locations cl
             JOIN procedures p ON p.id = cl.entity_id AND cl.entity_type = 'procedure'
             JOIN locations l ON l.id = cl.location_id
             WHERE cl.id = $1`,
            [numericId]
        );

        if (slugRows[0]) {
            // Revalidate the specific content-location page for all locales
            const { procedure_slug, location_slug } = slugRows[0];
            revalidateTag(`procedure-location-${procedure_slug}-${location_slug}`, { expire: 0 });

            log.info('Sitemap and page cache revalidated after content location update', {
                requestId,
                contentLocationId: numericId,
                procedureSlug: procedure_slug,
                locationSlug: location_slug,
                changedFields: {
                    robotsDirectives: body.robotsDirectives !== undefined,
                    canonicalUrl: body.canonicalUrl !== undefined,
                    isPublished: body.isPublished !== undefined,
                    isCanonical: body.isCanonical !== undefined,
                    aiGeneratedContent: body.aiGeneratedContent !== undefined,
                    contentVariant: body.contentVariant !== undefined,
                },
            });
        }
    }

    log.info('Content location updated', {
        requestId,
        route: `/api/content-locations/${id}`,
        adminId: auth.user.id,
        contentLocationId: numericId,
        revision: nextRevision,
    });

    return NextResponse.json(
        { success: true, data: { id: numericId, revision: nextRevision } },
        { headers: { 'x-request-id': requestId } }
    );
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/content-locations/[id]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const numericId = parseInt(id, 10);
    if (!Number.isFinite(numericId)) {
        return NextResponse.json(
            { success: false, error: 'Invalid ID' },
            { status: 400, headers: { 'x-request-id': requestId } }
        );
    }

    const { searchParams } = new URL(request.url);
    const permanent = searchParams.get('permanent') === 'true';

    // Get slugs before deletion for revalidation
    const { rows: slugRows } = await query<{ procedure_slug: string; location_slug: string }>(
        `SELECT p.slug AS procedure_slug, l.slug AS location_slug
         FROM content_locations cl
         JOIN procedures p ON p.id = cl.entity_id AND cl.entity_type = 'procedure'
         JOIN locations l ON l.id = cl.location_id
         WHERE cl.id = $1`,
        [numericId]
    );

    if (permanent) {
        // Only superadmin can permanently delete
        if (auth.user.role !== 'superadmin') {
            return NextResponse.json(
                { success: false, error: 'Only superadmin can permanently delete' },
                { status: 403, headers: { 'x-request-id': requestId } }
            );
        }
        await query('DELETE FROM content_locations WHERE id = $1', [numericId]);
        log.info('Content location permanently deleted', {
            requestId,
            adminId: auth.user.id,
            contentLocationId: numericId,
        });
    } else {
        // Soft delete
        await query(
            'UPDATE content_locations SET is_deleted = 1, deleted_at = NOW(), deleted_by = $1, updated_at = NOW() WHERE id = $2',
            [auth.user.id, numericId]
        );
        log.info('Content location soft deleted', {
            requestId,
            adminId: auth.user.id,
            contentLocationId: numericId,
        });
    }

    // Revalidate sitemap after deletion (affects indexability)
    revalidateTag('local-seo-sitemap', { expire: 0 });
    revalidateTag('sitemap', { expire: 0 });
    revalidateTag('procedures', { expire: 0 });
    revalidateTag('locations', { expire: 0 });

    if (slugRows[0]) {
        const { procedure_slug, location_slug } = slugRows[0];
        revalidateTag(`procedure-location-${procedure_slug}-${location_slug}`, { expire: 0 });
    }

    return NextResponse.json(
        { success: true, data: { id: numericId, permanent } },
        { headers: { 'x-request-id': requestId } }
    );
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/content-locations/[id]' });
