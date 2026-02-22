import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const activeOnly = searchParams.get('active_only') !== 'false';
        const lang = searchParams.get('lang');

        let sql = 'SELECT * FROM staff';
        if (activeOnly) sql += ' WHERE is_active = 1';
        sql += ' ORDER BY order_index ASC, name ASC';

        const { rows } = await query(sql);

        // Apply translations if non-Polish language requested
        if (lang && lang !== 'pl' && rows.length > 0) {
            const ids = rows.map((r) => r.id);
            const { rows: translations } = await query(
                `SELECT entity_id, field_name, translated_value
                 FROM content_translations
                 WHERE entity_type = 'staff' AND language = $1 AND entity_id = ANY($2)`,
                [lang, ids]
            );
            const tMap = new Map<string, Map<string, string>>();
            for (const t of translations) {
                if (!tMap.has(String(t.entity_id))) tMap.set(String(t.entity_id), new Map());
                tMap.get(String(t.entity_id))!.set(t.field_name, t.translated_value);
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
        console.error('Error fetching staff:', e);
        return error('Failed to fetch staff', 500);
    }
}
