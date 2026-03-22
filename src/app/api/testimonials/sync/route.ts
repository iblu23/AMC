import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            reviews?: Array<{
                author?: string;
                content?: string;
                rating?: number;
                source?: string;
                external_id?: string;
                procedure_name?: string;
                doctor_name?: string;
                review_date?: string;
            }>;
        };

        if (!Array.isArray(body.reviews) || body.reviews.length === 0) {
            return error('reviews array is required', 400);
        }

        if (body.reviews.length > 200) {
            return error('Max 200 reviews per sync batch', 400);
        }

        let inserted = 0;
        let skipped = 0;
        const errors: Array<{ external_id?: string; error: string }> = [];

        for (const review of body.reviews) {
            try {
                const {
                    author,
                    content,
                    rating = 5,
                    source = 'ZnanyLekarz',
                    external_id,
                    procedure_name,
                    doctor_name,
                    review_date,
                } = review;

                if (!author || !content) {
                    errors.push({ external_id, error: 'Missing author or content' });
                    continue;
                }

                const ratingInt = Math.min(
                    5,
                    Math.max(1, Number.parseInt(String(rating), 10) || 5)
                );
                const reviewDateVal = review_date ? new Date(review_date) : null;

                const upsertRes = await query<{ was_inserted: boolean }>(
                    `INSERT INTO testimonials (author, content, rating, source, external_id, procedure_name, doctor_name, is_visible, order_index, review_date)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, 1, 0, $8)
                     ON CONFLICT (source, external_id) DO UPDATE SET review_date = EXCLUDED.review_date WHERE testimonials.review_date IS NULL
                     RETURNING (xmax = 0) AS was_inserted`,
                    [
                        author,
                        content,
                        ratingInt,
                        source,
                        external_id || null,
                        procedure_name || null,
                        doctor_name || null,
                        reviewDateVal,
                    ]
                );

                if (upsertRes.rows[0]?.was_inserted) {
                    inserted++;
                } else {
                    skipped++;
                }
            } catch (err) {
                errors.push({
                    external_id: review.external_id,
                    error: err instanceof Error ? err.message : String(err),
                });
            }
        }

        return success({ inserted, skipped, errors });
    } catch (e) {
        log.error('Error syncing testimonials', {
            route: '/api/testimonials/sync',
            error: e,
        });
        return error('Sync failed', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/testimonials/sync' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
