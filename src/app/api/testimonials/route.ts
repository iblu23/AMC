import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { requireAdmin } from './auth';
import { contentTranslations, siteSettings, testimonials } from '@/db/schema';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { toTestimonialApiRow } from './_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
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

        const whereClause = all ? undefined : eq(testimonials.isVisible, 1);

        const rows = await db
            .select()
            .from(testimonials)
            .where(whereClause)
            .orderBy(sql`${testimonials.reviewDate} DESC NULLS LAST`, desc(testimonials.createdAt))
            .limit(limit);

        const apiRows = rows.map(toTestimonialApiRow);

        // Apply translations if non-Polish language
        if (lang && lang !== 'pl' && apiRows.length > 0) {
            const ids = apiRows.map((r) => r.id);
            const translations = await db
                .select({
                    entityId: contentTranslations.entityId,
                    fieldName: contentTranslations.fieldName,
                    value: contentTranslations.value,
                })
                .from(contentTranslations)
                .where(
                    and(
                        eq(contentTranslations.entityType, 'testimonials'),
                        eq(contentTranslations.lang, lang),
                        inArray(contentTranslations.entityId, ids)
                    )
                );
            const tMap = new Map<string, Map<string, string>>();
            for (const t of translations) {
                if (!tMap.has(String(t.entityId))) tMap.set(String(t.entityId), new Map());
                tMap.get(String(t.entityId))!.set(t.fieldName, t.value ?? '');
            }
            for (const row of apiRows) {
                const fields = tMap.get(String(row.id));
                if (fields) {
                    for (const [field, value] of fields) {
                        if (value) (row as Record<string, unknown>)[field] = value;
                    }
                }
            }
        }

        const settingsRows = await db
            .select({ value: siteSettings.value })
            .from(siteSettings)
            .where(eq(siteSettings.key, 'testimonials_total_review_count'))
            .limit(1);
        const totalReviewCount = settingsRows[0]?.value ? Number(settingsRows[0].value) : null;

        return success({ testimonials: apiRows, totalReviewCount });
    } catch (e) {
        log.error('Error fetching testimonials', {
            route: '/api/testimonials',
            error: e,
        });
        return error('Failed to fetch testimonials', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/testimonials' });

async function POSTHandler(request: NextRequest) {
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

        const createdRows = await db
            .insert(testimonials)
            .values({
                author,
                content,
                rating,
                source,
                externalId,
                procedureName,
                doctorName,
                isVisible,
                orderIndex,
                reviewDate: reviewDate ? reviewDate.toISOString() : null,
            })
            .returning();
        const created = createdRows[0];

        return Response.json(
            {
                success: true,
                data: toTestimonialApiRow(created),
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

export const POST = withErrorHandling(POSTHandler, { route: '/api/testimonials' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
