import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const lang = request.nextUrl.searchParams.get('lang');

        const { rows: procedures } = await query(
            `SELECT id, name, category, subcategory, price, price_text
             FROM procedures
             WHERE is_active = 1 AND (price > 0 OR price_text IS NOT NULL)
             ORDER BY category, subcategory, name`
        );

        let translatedProcs = procedures;
        if (lang && lang !== 'pl' && procedures.length > 0) {
            const ids = procedures.map((r) => r.id);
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
            translatedProcs = procedures.map((row) => {
                const fields = tMap.get(String(row.id));
                if (!fields) return row;
                const translated: Record<string, unknown> = { ...row };
                for (const [field, value] of fields) {
                    if (value) translated[field] = value;
                }
                return translated;
            });
        }

        const grouped: Record<string, Array<{ name: string; price: string; subcategory: string | null }>> = {};
        for (const proc of translatedProcs) {
            const category = (proc.category as string) || 'Inne';
            if (!grouped[category]) grouped[category] = [];
            grouped[category].push({
                name: proc.name as string,
                price: (proc.price_text as string) || `${Number(proc.price).toLocaleString('pl-PL')} zł`,
                subcategory: proc.subcategory as string | null,
            });
        }

        const priceList = Object.entries(grouped).map(([category, items]) => ({
            category,
            items: items.map((item) => ({ name: item.name, price: item.price })),
        }));

        return success(priceList);
    } catch (e) {
        console.error('Error fetching price list:', e);
        return error('Failed to fetch price list', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
