import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const DEFAULT_DURATION_MINUTES = 60;

const generateSlug = (name: string) =>
    name
        .toLowerCase()
        .replace(/[ąàáâãäå]/g, 'a')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[ìíîï]/g, 'i')
        .replace(/[ółòóôõö]/g, 'o')
        .replace(/[ùúûü]/g, 'u')
        .replace(/[ćç]/g, 'c')
        .replace(/[ńñ]/g, 'n')
        .replace(/[śš]/g, 's')
        .replace(/[źżž]/g, 'z')
        .replace(/[łľ]/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);

function toBool(input: unknown, fallback = false): boolean {
    if (typeof input === 'boolean') return input;
    if (typeof input === 'number') return input !== 0;
    if (typeof input === 'string') {
        const normalized = input.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
        if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    }
    return fallback;
}

type ServiceCreatePayload = {
    name: string;
    description: string | null;
    durationMinutes: number;
    price: number;
    category: string | null;
    requiresConsultation: boolean;
    imageUrl: string | null;
};

async function parseCreatePayload(request: NextRequest): Promise<
    | { ok: true; payload: ServiceCreatePayload }
    | { ok: false; response: Response }
> {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        const uploadedImage = form.get('image');
        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            return {
                ok: false,
                response: Response.json(
                    {
                        success: false,
                        error: 'Direct service image upload is not migrated yet. Upload image first and pass image_url.',
                    },
                    { status: 501 }
                ),
            };
        }

        const price = Number.parseFloat(String(form.get('price') ?? ''));
        return {
            ok: true,
            payload: {
                name: String(form.get('name') ?? '').trim(),
                description: String(form.get('description') ?? '').trim() || null,
                durationMinutes:
                    Number.parseInt(String(form.get('duration_minutes') ?? ''), 10) ||
                    DEFAULT_DURATION_MINUTES,
                price,
                category: String(form.get('category') ?? '').trim() || null,
                requiresConsultation: toBool(form.get('requires_consultation')),
                imageUrl: String(form.get('image_url') ?? '').trim() || null,
            },
        };
    }

    const body = (await request.json()) as {
        name?: string;
        description?: string;
        duration_minutes?: number;
        price?: number;
        category?: string;
        requires_consultation?: boolean | number | string;
        image_url?: string;
    };

    return {
        ok: true,
        payload: {
            name: String(body.name ?? '').trim(),
            description: (body.description ?? '').trim() || null,
            durationMinutes: body.duration_minutes ?? DEFAULT_DURATION_MINUTES,
            price: Number(body.price),
            category: (body.category ?? '').trim() || null,
            requiresConsultation: toBool(body.requires_consultation),
            imageUrl: (body.image_url ?? '').trim() || null,
        },
    };
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const lang = searchParams.get('lang');
        const category = searchParams.get('category');
        const activeOnlyParam = searchParams.get('active_only');
        const activeOnly = activeOnlyParam == null ? true : activeOnlyParam === 'true';

        const conditions: string[] = [];
        const params: unknown[] = [];

        if (activeOnly) {
            conditions.push('is_active = 1');
        }
        if (category) {
            params.push(category);
            conditions.push(`category = $${params.length}`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const { rows } = await query(
            `SELECT * FROM services ${whereClause} ORDER BY category NULLS LAST, name ASC`,
            params
        );

        type ServiceRow = (typeof rows)[number] & { id: number };
        let resultRows: ServiceRow[] = rows as ServiceRow[];

        if (lang && lang !== 'pl' && resultRows.length > 0) {
            const ids = resultRows.map((r) => r.id);
            const { rows: translations } = await query(
                `SELECT entity_id, field_name, value
                 FROM content_translations
                 WHERE entity_type = 'services' AND lang = $1 AND entity_id = ANY($2)`,
                [lang, ids]
            );
            const tMap = new Map<string, Map<string, string>>();
            for (const t of translations) {
                if (!tMap.has(String(t.entity_id))) tMap.set(String(t.entity_id), new Map());
                tMap.get(String(t.entity_id))!.set(t.field_name, t.value);
            }

            resultRows = resultRows.map((row) => {
                const fields = tMap.get(String(row.id));
                if (!fields) return row;
                const translated: Record<string, string> = {};
                for (const [field, value] of fields) {
                    if (value) translated[field] = value;
                }
                return { ...row, ...translated };
            });
        }

        return success(resultRows);
    } catch (e) {
        console.error('Error fetching services', {
            error: e instanceof Error ? e.message : e,
            stack: e instanceof Error ? e.stack : undefined,
        });
        return error('Failed to fetch services', 500);
    }
}

export async function POST(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const parsed = await parseCreatePayload(request);
        if (!parsed.ok) return parsed.response;

        const { payload } = parsed;
        if (!payload.name) {
            return error('Name is required', 400);
        }
        if (!Number.isFinite(payload.price)) {
            return error('Price is required', 400);
        }

        let slug = generateSlug(payload.name);
        const { rows: existingRows } = await query<{ id: number }>(
            'SELECT id FROM services WHERE slug = $1',
            [slug]
        );
        if (existingRows[0]) {
            slug = `${slug}-${Date.now()}`;
        }

        const { rows } = await query(
            `INSERT INTO services
                (name, slug, description, duration_minutes, price, category, image_url, requires_consultation)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                payload.name,
                slug,
                payload.description,
                payload.durationMinutes,
                payload.price,
                payload.category,
                payload.imageUrl,
                payload.requiresConsultation ? 1 : 0,
            ]
        );

        return Response.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (e) {
        console.error('Error creating service', e);
        return error('Failed to create service', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
