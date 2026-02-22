import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage, verifyToken } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

function parseRouteId(input: string): number {
    const parsed = Number.parseInt(input, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    try {
        const { slugOrId } = await params;
        const lang = request.nextUrl.searchParams.get('lang');

        const { rows: procRows } = await query(
            `SELECT p.*,
                STRING_AGG(DISTINCT sp.staff_id::text, ',') as assigned_staff_ids
             FROM procedures p
             LEFT JOIN staff_procedures sp ON p.id = sp.procedure_id
             WHERE p.slug = $1 OR p.id = $2
             GROUP BY p.id`,
            [slugOrId, parseRouteId(slugOrId)]
        );

        const procedure = procRows[0] as Record<string, unknown> | undefined;
        if (!procedure) {
            return error('Procedure not found', 404);
        }

        const procId = procedure.id as number;

        const { rows: assignedStaff } = await query(
            `SELECT s.id, s.name, s.title, s.specialization, s.image_url
             FROM staff s
             INNER JOIN staff_procedures sp ON s.id = sp.staff_id
             WHERE sp.procedure_id = $1`,
            [procId]
        );

        const { rows: steps } = await query(
            `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.procedure_id = $1
             ORDER BY ps.order_index ASC`,
            [procId]
        );

        const staffIdsStr = procedure.assigned_staff_ids as string | null;
        const assignedStaffIds = staffIdsStr ? staffIdsStr.split(',').map(Number) : [];
        const staffIdsJson = procedure.staff_ids as string | null;
        const staffIds = staffIdsJson ? JSON.parse(staffIdsJson) : [];

        let result = {
            ...procedure,
            assigned_staff_ids: assignedStaffIds,
            staff_ids: staffIds,
            assigned_staff: assignedStaff,
            steps,
        };

        if (lang && lang !== 'pl') {
            const { rows: procTranslations } = await query<{ field_name: string; value: string }>(
                `SELECT field_name, value FROM content_translations
                 WHERE entity_type = 'procedures' AND lang = $1 AND entity_id = $2`,
                [lang, procId]
            );
            if (procTranslations.length > 0) {
                const translated: Record<string, string> = {};
                for (const t of procTranslations) {
                    if (t.value) translated[t.field_name] = t.value;
                }
                result = { ...result, ...translated };
            }

            if (steps.length > 0) {
                const stepIds = steps.map((s: Record<string, unknown>) => s.id as number);
                const { rows: stepTranslations } = await query(
                    `SELECT entity_id, field_name, value FROM content_translations
                     WHERE entity_type = 'procedure_steps' AND lang = $1 AND entity_id = ANY($2)`,
                    [lang, stepIds]
                );
                const tMap = new Map<string, Map<string, string>>();
                for (const t of stepTranslations) {
                    if (!tMap.has(String(t.entity_id))) tMap.set(String(t.entity_id), new Map());
                    tMap.get(String(t.entity_id))!.set(t.field_name as string, t.value as string);
                }
                result.steps = steps.map((step: Record<string, unknown>) => {
                    const fields = tMap.get(String(step.id));
                    if (!fields) return step;
                    const translatedStep: Record<string, unknown> = { ...step };
                    for (const [field, value] of fields) {
                        if (value) translatedStep[field] = value;
                    }
                    return translatedStep;
                });
            }
        }

        return success(result);
    } catch (e) {
        console.error('Error fetching procedure:', e);
        return error('Failed to fetch procedure', 500);
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slugOrId } = await params;
        const { rows: existingRows } = await query(
            'SELECT * FROM procedures WHERE slug = $1 OR id = $2',
            [slugOrId, parseRouteId(slugOrId)]
        );
        const existing = existingRows[0] as Record<string, unknown> | undefined;
        if (!existing) {
            return error('Procedure not found', 404);
        }

        const procId = existing.id as number;
        const contentType = request.headers.get('content-type') ?? '';
        let body: Record<string, unknown> = {};

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const uploadedImage = form.get('image');
            if (uploadedImage instanceof File && uploadedImage.size > 0) {
                return Response.json(
                    { success: false, error: 'Direct procedure image upload not migrated yet. Upload image first and pass image_url.' },
                    { status: 501 }
                );
            }
            for (const [key, value] of form.entries()) {
                if (!(value instanceof File)) body[key] = value;
            }
        } else {
            body = (await request.json()) as Record<string, unknown>;
        }

        const name = body.name !== undefined ? String(body.name).trim() : existing.name;
        const category = body.category !== undefined ? (String(body.category).trim() || null) : existing.category;
        const subcategory = body.subcategory !== undefined ? (String(body.subcategory).trim() || null) : existing.subcategory;
        const description = body.description !== undefined ? (String(body.description).trim() || null) : existing.description;
        const requirements = body.requirements !== undefined ? (String(body.requirements).trim() || null) : existing.requirements;
        const newPrice = body.price !== undefined ? parseFloat(String(body.price)) : existing.price;
        const priceText = body.price_text !== undefined ? (String(body.price_text).trim() || null) : existing.price_text;
        const durationMinutes = body.duration_minutes !== undefined ? Number(body.duration_minutes) : existing.duration_minutes;
        const imageUrl = body.image_url !== undefined ? (String(body.image_url).trim() || null) : existing.image_url;
        const serviceId = body.service_id !== undefined ? (body.service_id ? Number.parseInt(String(body.service_id), 10) : null) : existing.service_id;

        const isActive = body.is_active !== undefined
            ? (String(body.is_active) === 'false' || body.is_active === false ? 0 : 1)
            : existing.is_active;
        const isFeatured = body.is_featured !== undefined
            ? (String(body.is_featured) === 'true' || body.is_featured === true ? 1 : 0)
            : (existing.is_featured || 0);

        const staffIdsRaw = body.staff_ids;
        const staffIdsJson = staffIdsRaw
            ? JSON.stringify(Array.isArray(staffIdsRaw) ? staffIdsRaw : JSON.parse(String(staffIdsRaw)))
            : existing.staff_ids;

        if (body.price !== undefined && Number(newPrice) !== Number(existing.price)) {
            const user = verifyToken(request.headers.get('authorization'));
            await query(
                'INSERT INTO price_history (procedure_id, old_price, new_price, changed_by) VALUES ($1, $2, $3, $4)',
                [procId, existing.price, newPrice, user?.id || null]
            );
        }

        await query(
            `UPDATE procedures SET
                name = $1, category = $2, subcategory = $3, description = $4, requirements = $5,
                price = $6, price_text = $7, duration_minutes = $8, image_url = $9, is_active = $10,
                is_featured = $11, staff_ids = $12, service_id = $13, updated_at = CURRENT_TIMESTAMP
             WHERE id = $14`,
            [name, category, subcategory, description, requirements, newPrice, priceText, durationMinutes, imageUrl, isActive, isFeatured, staffIdsJson, serviceId, procId]
        );

        if (staffIdsRaw !== undefined) {
            await query('DELETE FROM staff_procedures WHERE procedure_id = $1', [procId]);
            const staffArray: number[] = staffIdsRaw
                ? (Array.isArray(staffIdsRaw) ? staffIdsRaw : JSON.parse(String(staffIdsRaw)))
                : [];
            for (const sid of staffArray) {
                await query(
                    'INSERT INTO staff_procedures (staff_id, procedure_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
                    [sid, procId]
                );
            }
        }

        const { rows } = await query('SELECT * FROM procedures WHERE id = $1', [procId]);
        return success(rows[0]);
    } catch (e) {
        console.error('Error updating procedure:', e);
        return error('Failed to update procedure', 500);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slugOrId } = await params;
        const { rows } = await query(
            'SELECT id, image_url FROM procedures WHERE slug = $1 OR id = $2',
            [slugOrId, parseRouteId(slugOrId)]
        );
        if (!rows[0]) {
            return error('Procedure not found', 404);
        }

        await query('DELETE FROM procedures WHERE id = $1', [rows[0].id]);
        return success({ message: 'Procedure deleted successfully' });
    } catch (e) {
        console.error('Error deleting procedure:', e);
        return error('Failed to delete procedure', 500);
    }
}

export const POST = methodNotAllowed('POST');
