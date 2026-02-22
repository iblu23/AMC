import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '10');
        const publishedOnly = searchParams.get('published_only') !== 'false';
        const lang = searchParams.get('lang');
        const offset = (page - 1) * limit;

        const whereClause = publishedOnly ? 'WHERE is_published = 1' : '';

        const totalResult = await query(`SELECT COUNT(*) as count FROM news ${whereClause}`);
        const total = parseInt(totalResult.rows[0].count);

        const { rows: news } = await query(
            `SELECT n.*, s.name as author_name
             FROM news n
             LEFT JOIN staff s ON n.author_id = s.id
             ${whereClause}
             ORDER BY published_at DESC, created_at DESC
             LIMIT $1 OFFSET $2`,
            [limit, offset]
        );

        if (lang && lang !== 'pl' && news.length > 0) {
            const ids = news.map((r) => r.id);
            const { rows: translations } = await query(
                `SELECT entity_id, field_name, translated_value
                 FROM content_translations
                 WHERE entity_type = 'news' AND language = $1 AND entity_id = ANY($2)`,
                [lang, ids]
            );
            const tMap = new Map<string, Map<string, string>>();
            for (const t of translations) {
                if (!tMap.has(String(t.entity_id))) tMap.set(String(t.entity_id), new Map());
                tMap.get(String(t.entity_id))!.set(t.field_name, t.translated_value);
            }
            for (const row of news) {
                const fields = tMap.get(String(row.id));
                if (fields) {
                    for (const [field, value] of fields) {
                        if (value) (row as Record<string, unknown>)[field] = value;
                    }
                }
            }
        }

        return success(news, {
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        });
    } catch (e) {
        console.error('Error fetching news:', e);
        return error('Failed to fetch news', 500);
    }
}
