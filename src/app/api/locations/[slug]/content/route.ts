import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import { log as logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface LocationRow {
    id: number;
}

interface ContentRow {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    image_url: string | null;
    image_alt: string | null;
    published_at: string | null;
}

interface TranslationRow {
    entity_id: number;
    field_name: string;
    value: string;
}

export const GET = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ slug: string }> }) => {
        const requestId = request.headers.get('x-request-id') || crypto.randomUUID();
        const { slug } = await params;
        const { searchParams } = new URL(request.url);

        const lang = (searchParams.get('lang') || 'pl').toLowerCase();
        const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '20', 10), 1), 100);
        const offset = Math.max(parseInt(searchParams.get('offset') || '0', 10), 0);

        const locationResult = await query<LocationRow>(
            `SELECT id
             FROM locations
             WHERE slug = $1 AND is_active = 1
             LIMIT 1`,
            [slug]
        );

        if (locationResult.rows.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Location not found' },
                { status: 404, headers: { 'x-request-id': requestId } }
            );
        }

        const locationId = locationResult.rows[0].id;

        const [{ rows: countRows }, { rows }] = await Promise.all([
            query<{ total: string }>(
                `SELECT COUNT(*)::text AS total
                 FROM news n
                 JOIN content_locations cl
                   ON cl.entity_type = 'news'
                  AND cl.entity_id = n.id
                  AND cl.location_id = $1
                 WHERE n.is_published = 1`,
                [locationId]
            ),
            query<ContentRow>(
                `SELECT n.id, n.title, n.slug, n.excerpt, n.content, n.image_url, n.image_alt, n.published_at
                 FROM news n
                 JOIN content_locations cl
                   ON cl.entity_type = 'news'
                  AND cl.entity_id = n.id
                  AND cl.location_id = $1
                 WHERE n.is_published = 1
                 ORDER BY n.published_at DESC NULLS LAST, n.updated_at DESC
                 LIMIT $2 OFFSET $3`,
                [locationId, limit, offset]
            ),
        ]);

        const articleIds = rows.map((row) => row.id);
        const translationMap = new Map<number, Record<string, string>>();

        if ((lang === 'en' || lang === 'de') && articleIds.length > 0) {
            const placeholders = articleIds.map((_, index) => `$${index + 2}`).join(', ');
            const translations = await query<TranslationRow>(
                `SELECT entity_id, field_name, value
                 FROM content_translations
                 WHERE entity_type = 'news'
                   AND lang = $1
                   AND entity_id IN (${placeholders})`,
                [lang, ...articleIds]
            );

            for (const translation of translations.rows) {
                const current = translationMap.get(translation.entity_id) || {};
                current[translation.field_name] = translation.value;
                translationMap.set(translation.entity_id, current);
            }
        }

        const data = rows.map((row) => {
            const localized = translationMap.get(row.id) || {};
            return {
                id: row.id,
                slug: row.slug,
                title: localized.title || row.title,
                excerpt: localized.excerpt || row.excerpt,
                content: localized.content || row.content,
                imageUrl: row.image_url,
                imageAlt: row.image_alt,
                publishedAt: row.published_at,
                canonicalUrl: `/blog/${row.slug}/${slug}`,
            };
        });

        logger.info('Fetched location content list', {
            requestId,
            route: '/api/locations/[slug]/content',
            locationSlug: slug,
            locationId,
            lang,
            limit,
            offset,
            count: data.length,
        });

        return NextResponse.json(
            {
                success: true,
                data,
                meta: {
                    limit,
                    offset,
                    total: Number(countRows[0]?.total || 0),
                    lang,
                },
            },
            {
                headers: {
                    'x-request-id': requestId,
                },
            }
        );
    },
    { route: '/api/locations/[slug]/content' }
);
