import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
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

        const { rows } = await query(
            `SELECT id, author, content, rating, procedure_name, doctor_name, review_date, source, created_at
             FROM testimonials
             WHERE is_visible = 1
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

        return success(rows);
    } catch (e) {
        log.error('Error fetching testimonials', {
            route: '/api/testimonials',
            error: e,
        });
        return error('Failed to fetch testimonials', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
