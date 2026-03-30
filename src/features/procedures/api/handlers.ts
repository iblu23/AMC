import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { proceduresLangSchema } from '../validation';

export async function getProceduresHandler(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const langRaw = searchParams.get('lang') ?? undefined;
        const lang = proceduresLangSchema.safeParse(langRaw).success ? langRaw : undefined;

        const { rows } = await query(`
            SELECT p.*, s.name as service_name
            FROM procedures p
            LEFT JOIN services s ON p.service_id = s.id
            ORDER BY p.name ASC
        `);

        if (lang && lang !== 'pl' && rows.length > 0) {
            const ids = rows.map((r) => r.id);
            const { rows: translations } = await query(
                `SELECT entity_id, field_name, value
                 FROM content_translations
                 WHERE entity_type = 'procedures' AND lang = $1 AND entity_id = ANY($2)`,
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
    } catch {
        return error('Failed to fetch procedures', 500);
    }
}
