import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import { log as logger } from '@/lib/logger';
import { listStaffInService } from '@/server/services/staffService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface LocationRow {
    id: number;
    slug: string;
}

interface StaffBaseRow {
    id: number;
    name: string;
    slug: string;
    title: string;
    specialization: string | null;
    image_url: string | null;
    image_alt: string | null;
    seo_description: string | null;
    order_index: number;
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
            `SELECT id, slug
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
                 FROM staff s
                 WHERE s.is_active = 1
                   AND (
                        EXISTS (
                            SELECT 1
                            FROM staff_locations sl
                            WHERE sl.staff_id = s.id
                              AND sl.location_id = $1
                              AND sl.is_active = 1
                        )
                        OR EXISTS (
                            SELECT 1
                            FROM content_locations cl
                            WHERE cl.entity_type = 'staff'
                              AND cl.entity_id = s.id
                              AND cl.location_id = $1
                        )
                   )`,
                [locationId]
            ),
            query<StaffBaseRow>(
                `SELECT s.id, s.name, s.slug, s.title, s.specialization, s.image_url,
                        s.image_alt, s.seo_description, s.order_index
                 FROM staff s
                 WHERE s.is_active = 1
                   AND (
                        EXISTS (
                            SELECT 1
                            FROM staff_locations sl
                            WHERE sl.staff_id = s.id
                              AND sl.location_id = $1
                              AND sl.is_active = 1
                        )
                        OR EXISTS (
                            SELECT 1
                            FROM content_locations cl
                            WHERE cl.entity_type = 'staff'
                              AND cl.entity_id = s.id
                              AND cl.location_id = $1
                        )
                   )
                 ORDER BY s.order_index ASC, s.name ASC
                 LIMIT $2 OFFSET $3`,
                [locationId, limit, offset]
            ),
        ]);

        const translatedStaff =
            lang === 'en' || lang === 'de'
                ? await listStaffInService({ activeOnly: true, lang })
                : [];
        const translationMap = new Map(
            translatedStaff.map((row) => [Number((row as Record<string, unknown>).id), row])
        );

        const data = rows.map((row) => {
            const translated = translationMap.get(row.id) as Record<string, unknown> | undefined;
            return {
                id: row.id,
                slug: row.slug,
                name: (translated?.name as string) || row.name,
                title: (translated?.title as string) || row.title,
                specialization:
                    (translated?.specialization as string | null | undefined) || row.specialization,
                imageUrl: row.image_url,
                imageAlt: row.image_alt,
                seoDescription:
                    (translated?.seo_description as string | null | undefined) ||
                    row.seo_description,
            };
        });

        logger.info('Fetched location staff list', {
            requestId,
            route: '/api/locations/[slug]/staff',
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
    { route: '/api/locations/[slug]/staff' }
);
