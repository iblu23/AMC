import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { PERMISSIONS, requirePermission } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

type StaffCreatePayload = {
    name: string;
    title: string;
    specialization: string | null;
    bio: string | null;
    imageUrl: string | null;
    email: string | null;
    phone: string | null;
    orderIndex: number;
};

async function parseCreatePayload(request: NextRequest): Promise<
    | { ok: true; payload: StaffCreatePayload }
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
                        error: 'Direct staff image upload is not migrated yet. Upload image first and pass image_url.',
                    },
                    { status: 501 }
                ),
            };
        }

        return {
            ok: true,
            payload: {
                name: String(form.get('name') ?? '').trim(),
                title: String(form.get('title') ?? '').trim(),
                specialization: String(form.get('specialization') ?? '').trim() || null,
                bio: String(form.get('bio') ?? '').trim() || null,
                imageUrl: String(form.get('image_url') ?? '').trim() || null,
                email: String(form.get('email') ?? '').trim() || null,
                phone: String(form.get('phone') ?? '').trim() || null,
                orderIndex: Number.parseInt(String(form.get('order_index') ?? '0'), 10) || 0,
            },
        };
    }

    const body = (await request.json()) as {
        name?: string;
        title?: string;
        specialization?: string;
        bio?: string;
        image_url?: string;
        email?: string;
        phone?: string;
        order_index?: number;
    };

    return {
        ok: true,
        payload: {
            name: String(body.name ?? '').trim(),
            title: String(body.title ?? '').trim(),
            specialization: String(body.specialization ?? '').trim() || null,
            bio: String(body.bio ?? '').trim() || null,
            imageUrl: String(body.image_url ?? '').trim() || null,
            email: String(body.email ?? '').trim() || null,
            phone: String(body.phone ?? '').trim() || null,
            orderIndex: Number.isFinite(Number(body.order_index)) ? Number(body.order_index) : 0,
        },
    };
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const activeOnly = searchParams.get('active_only') !== 'false';
        const lang = searchParams.get('lang');

        let sql = 'SELECT * FROM staff';
        if (activeOnly) sql += ' WHERE is_active = 1';
        sql += ' ORDER BY order_index ASC, name ASC';

        const { rows } = await query(sql);

        if (lang && lang !== 'pl' && rows.length > 0) {
            const ids = rows.map((r) => r.id);
            const { rows: translations } = await query(
                `SELECT entity_id, field_name, value
                 FROM content_translations
                 WHERE entity_type = 'staff' AND lang = $1 AND entity_id = ANY($2)`,
                [lang, ids]
            );

            const tMap = new Map<string, Map<string, string>>();
            for (const t of translations) {
                if (!tMap.has(String(t.entity_id))) tMap.set(String(t.entity_id), new Map());
                tMap.get(String(t.entity_id))!.set(t.field_name, t.value);
            }

            for (const row of rows) {
                const fields = tMap.get(String(row.id));
                if (!fields) continue;
                for (const [field, value] of fields) {
                    if (value) (row as Record<string, unknown>)[field] = value;
                }
            }
        }

        return success(rows);
    } catch (e) {
        console.error('Error fetching staff:', e);
        return error('Failed to fetch staff', 500);
    }
}

export async function POST(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const parsed = await parseCreatePayload(request);
        if (!parsed.ok) return parsed.response;

        const { payload } = parsed;
        if (!payload.name || !payload.title) {
            return error('Name and title are required', 400);
        }

        const { rows } = await query(
            `INSERT INTO staff
                (name, title, specialization, bio, image_url, email, phone, order_index)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                payload.name,
                payload.title,
                payload.specialization,
                payload.bio,
                payload.imageUrl,
                payload.email,
                payload.phone,
                payload.orderIndex,
            ]
        );

        return Response.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (e) {
        console.error('Error creating staff member:', e);
        return error('Failed to create staff member', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
