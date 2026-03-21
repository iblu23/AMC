import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { requireAdmin } from './auth';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `testimonials:${clientIp}`,
            limit: 100,
            windowMs: 60_000,
        });

        if (!rateLimit.allowed) {
            return error('Rate limit exceeded', 429);
        }

        const { searchParams } = request.nextUrl;
        const limit = parseInt(searchParams.get('limit') || '30');
        const lang = searchParams.get('lang');
        const all = searchParams.get('all') === 'true';

        // Determine visibility condition based on 'all' parameter
        const visibilityCondition = all ? '1=1' : 'is_visible = 1';

        const { rows } = await query(
            `SELECT id, author, content, rating, procedure_name, doctor_name, review_date, source, created_at
             FROM testimonials
             WHERE ${visibilityCondition}
             ORDER BY review_date DESC NULLS LAST, created_at DESC
             LIMIT $1`,
            [limit]
        );

        // Apply translations if non-Polish language
        if (lang && lang !== 'pl' && rows.length > 0) {
            const ids = rows.map((r) => r.id);
            const { rows: translations } = await query(
                `SELECT entity_id, field_name, value
                 FROM content_translations
                 WHERE entity_type = 'testimonials' AND lang = $1 AND entity_id = ANY($2)`,
                [lang, ids]
            );
            const tMap = new Map<string, Map<string, string>>();
            for (const t of translations) {
                if (!tMap.has(String(t.entity_id))) tMap.set(String(t.entity_id), new Map());
                tMap.get(String(t.entity_id))!.set(t.field_name, t.value);
            }
            for (const row of rows) {
                const fields = tMap.get(String(row.id));
                if (fields) {
                    for (const [field, value] of fields) {
                        if (value) (row as Record<string, unknown>)[field] = value;
                    }
                }
            }
        }

        const { rows: settingsRows } = await query(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'testimonials_total_review_count'"
        );
        const totalReviewCount = settingsRows[0]?.setting_value
            ? Number(settingsRows[0].setting_value)
            : null;

        return success({ testimonials: rows, totalReviewCount });
    } catch (e) {
        log.error('Error fetching testimonials', {
            route: '/api/testimonials',
            error: e,
        });
        return error('Failed to fetch testimonials', 500);
    }
}

export async function POST(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as Record<string, unknown>;

        const author = String(body.author || '').trim();
        if (!author) return error('author is required', 400);

        const content = String(body.content || '').trim();
        if (!content) return error('content is required', 400);

        const rating = Math.min(5, Math.max(1, Number.parseInt(String(body.rating), 10) || 5));
        const source = String(body.source || 'manual').trim() || 'manual';
        const externalId = body.external_id ? String(body.external_id).trim() : null;
        const procedureName = body.procedure_name ? String(body.procedure_name).trim() : null;
        const doctorName = body.doctor_name ? String(body.doctor_name).trim() : null;
        const isVisible = body.is_visible === undefined ? 1 : body.is_visible ? 1 : 0;
        const orderIndex = Number.isFinite(Number(body.order_index)) ? Number(body.order_index) : 0;
        const reviewDate = body.review_date ? new Date(String(body.review_date)) : null;

        if (reviewDate && Number.isNaN(reviewDate.getTime())) {
            return error('Invalid review_date', 400);
        }

        const { rows } = await query(
            `INSERT INTO testimonials
             (author, content, rating, source, external_id, procedure_name, doctor_name, is_visible, order_index, review_date)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING *`,
            [
                author,
                content,
                rating,
                source,
                externalId,
                procedureName,
                doctorName,
                isVisible,
                orderIndex,
                reviewDate,
            ]
        );

        return Response.json(
            {
                success: true,
                data: rows[0],
            },
            { status: 201 }
        );
    } catch (e) {
        log.error('Error creating testimonial', {
            route: '/api/testimonials',
            error: e,
        });
        return error('Failed to create testimonial', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
