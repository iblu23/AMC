import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { query } from '@/lib/db';
import { requireServicesManage } from '@/app/api/procedures/auth';
import { verifyTokenFromRequest } from '@/server/services/authService';
import {
    bulkDeleteProceduresInService,
    listCategoriesInService,
    listFeaturedProceduresInService,
    listPriceListInService,
    deleteProcedureInService,
    getProcedureInService,
    listProceduresInService,
    ProceduresDomainError,
    updateProcedureInService,
} from '@/server/services/proceduresService';
import {
    assignStaffSchema,
    procedureBulkDeleteSchema,
    procedureBulkPriceUpdateSchema,
    procedureStepSchema,
    procedureStepsBulkSchema,
    procedureStepUpdateSchema,
    procedureUpdateSchema,
    reorderStepsSchema,
} from '@/server/validators/procedures';

function unsupportedUploadResponse() {
    return NextResponse.json(
        {
            success: false,
            error: 'Direct procedure image upload not migrated yet. Upload image first and pass image_url.',
        },
        { status: 501 }
    );
}

function parseFormValue(value: FormDataEntryValue | null): string | undefined {
    if (value === null) return undefined;
    return String(value);
}

function parseNumericId(value: string): number | null {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? null : parsed;
}

function handleError(error: unknown, fallbackMessage: string): NextResponse {
    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    if (error instanceof ProceduresDomainError) {
        return NextResponse.json(
            { success: false, error: error.message },
            { status: error.statusCode }
        );
    }

    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}

async function parseUpdatePayload(request: NextRequest) {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        const uploadedImage = form.get('image');
        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            throw unsupportedUploadResponse();
        }

        const staffIdsRaw = form.get('staff_ids');
        const staff_ids = staffIdsRaw
            ? Array.isArray(staffIdsRaw)
                ? staffIdsRaw
                : JSON.parse(String(staffIdsRaw))
            : undefined;

        return procedureUpdateSchema.parse({
            name: parseFormValue(form.get('name')),
            category: parseFormValue(form.get('category')),
            subcategory: parseFormValue(form.get('subcategory')),
            description: parseFormValue(form.get('description')),
            requirements: parseFormValue(form.get('requirements')),
            price: parseFormValue(form.get('price')),
            price_text: parseFormValue(form.get('price_text')),
            duration_minutes: parseFormValue(form.get('duration_minutes')),
            image_url: parseFormValue(form.get('image_url')),
            service_id: parseFormValue(form.get('service_id')),
            is_active: parseFormValue(form.get('is_active')),
            is_featured: parseFormValue(form.get('is_featured')),
            staff_ids,
        });
    }

    const body = await request.json();
    return procedureUpdateSchema.parse(body);
}

export async function listProcedures(request: NextRequest) {
    try {
        const url = new URL(request.url);
        const lang = url.searchParams.get('lang') ?? undefined;
        const result = await listProceduresInService(lang);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch procedures');
    }
}

export async function getProcedure(request: NextRequest, slugOrId: string) {
    try {
        const url = new URL(request.url);
        const lang = url.searchParams.get('lang') ?? undefined;
        const result = await getProcedureInService(slugOrId, lang);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch procedure');
    }
}

export async function updateProcedure(request: NextRequest, slugOrId: string) {
    try {
        const user = verifyTokenFromRequest(request);
        const payload = await parseUpdatePayload(request);
        const result = await updateProcedureInService(slugOrId, payload, user);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof NextResponse) return error;
        return handleError(error, 'Failed to update procedure');
    }
}

export async function removeProcedure(slugOrId: string) {
    try {
        await deleteProcedureInService(slugOrId);
        return NextResponse.json({
            success: true,
            data: { message: 'Procedure deleted successfully' },
        });
    } catch (error) {
        return handleError(error, 'Failed to delete procedure');
    }
}

export async function deleteProceduresBulk(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const payload = procedureBulkDeleteSchema.parse(await request.json());
        await bulkDeleteProceduresInService(payload.ids);
        return NextResponse.json({
            success: true,
            data: { message: `Deleted ${payload.ids.length} procedures` },
        });
    } catch (error) {
        return handleError(error, 'Failed to bulk delete procedures');
    }
}

export async function bulkUpdateProcedurePrices(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const payload = procedureBulkPriceUpdateSchema.parse(await request.json());
        const user = verifyTokenFromRequest(request);

        for (const update of payload.updates) {
            await updateProcedureInService(
                String(update.id),
                {
                    price: update.price,
                },
                user
            );
        }

        return NextResponse.json({
            success: true,
            data: { message: `Updated ${payload.updates.length} procedure prices` },
        });
    } catch (error) {
        return handleError(error, 'Failed to bulk update prices');
    }
}

export async function listProcedureCategories() {
    try {
        const result = await listCategoriesInService();
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch categories');
    }
}

export async function removeProcedureCategory(request: NextRequest, category: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        if (!category) {
            return NextResponse.json(
                { success: false, error: 'Category is required' },
                { status: 400 }
            );
        }

        const subcategory = request.nextUrl.searchParams.get('subcategory');
        let whereClause = 'category = $1';
        const queryParams: unknown[] = [decodeURIComponent(category)];

        if (subcategory) {
            whereClause += ' AND subcategory = $2';
            queryParams.push(decodeURIComponent(subcategory));
        }

        const { rows } = await query(`SELECT id FROM procedures WHERE ${whereClause}`, queryParams);
        if (rows.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No procedures found in this category' },
                { status: 404 }
            );
        }

        await query(`DELETE FROM procedures WHERE ${whereClause}`, queryParams);
        return NextResponse.json({
            success: true,
            data: { message: `Deleted ${rows.length} procedures from category` },
        });
    } catch (error) {
        return handleError(error, 'Failed to delete category');
    }
}

export async function listFeaturedProcedures(request: NextRequest) {
    try {
        const url = new URL(request.url);
        const limit = Number.parseInt(url.searchParams.get('limit') ?? '4', 10);
        const lang = url.searchParams.get('lang') ?? undefined;
        const result = await listFeaturedProceduresInService(limit, lang);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch featured procedures');
    }
}

export async function listProcedurePriceList(request: NextRequest) {
    try {
        const url = new URL(request.url);
        const lang = url.searchParams.get('lang') ?? undefined;
        const procedures = (await listPriceListInService(lang)) as Array<Record<string, unknown>>;

        const grouped: Record<string, Array<{ name: string; price: string }>> = {};
        for (const proc of procedures) {
            const category = (proc.category as string) || 'Inne';
            if (!grouped[category]) grouped[category] = [];
            grouped[category].push({
                name: String(proc.name),
                price:
                    (proc.price_text as string | null) ||
                    `${Number(proc.price).toLocaleString('pl-PL')} zł`,
            });
        }

        const priceList = Object.entries(grouped).map(([category, items]) => ({
            category,
            items,
        }));

        return NextResponse.json({ success: true, data: priceList });
    } catch (error) {
        return handleError(error, 'Failed to fetch price list');
    }
}

export async function assignProcedureStaff(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const payload = assignStaffSchema.parse(await request.json());
        await updateProcedureInService(String(procedureId), { staff_ids: payload.staff_ids }, null);
        return NextResponse.json({
            success: true,
            data: { message: 'Staff assigned successfully' },
        });
    } catch (error) {
        return handleError(error, 'Failed to assign staff');
    }
}

export async function getProcedurePriceHistory(slugOrId: string) {
    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const { rows } = await query(
            `SELECT ph.*, au.name as changed_by_name
             FROM price_history ph
             LEFT JOIN admin_users au ON ph.changed_by = au.id
             WHERE ph.procedure_id = $1
             ORDER BY ph.changed_at DESC
             LIMIT 50`,
            [procedureId]
        );

        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        return handleError(error, 'Failed to fetch price history');
    }
}

export async function listProcedureSteps(slugOrId: string) {
    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const { rows } = await query(
            `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.procedure_id = $1
             ORDER BY ps.order_index ASC`,
            [procedureId]
        );

        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        return handleError(error, 'Failed to fetch procedure steps');
    }
}

export async function createProcedureStep(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const { rows: procRows } = await query('SELECT id FROM procedures WHERE id = $1', [
            procedureId,
        ]);
        if (!procRows[0]) {
            return NextResponse.json(
                { success: false, error: 'Procedure not found' },
                { status: 404 }
            );
        }

        const contentType = request.headers.get('content-type') ?? '';
        let input: { title?: string | null; instructions?: string | null; order_index?: number };

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const uploadedImage = form.get('image');
            if (uploadedImage instanceof File && uploadedImage.size > 0) {
                return NextResponse.json(
                    { success: false, error: 'Direct step image upload not migrated yet.' },
                    { status: 501 }
                );
            }

            input = {
                title: parseFormValue(form.get('title')) ?? null,
                instructions: parseFormValue(form.get('instructions')) ?? null,
                order_index: parseFormValue(form.get('order_index'))
                    ? Number.parseInt(String(form.get('order_index')), 10)
                    : undefined,
            };
        } else {
            input = procedureStepSchema.parse(await request.json());
        }

        let orderIndex = input.order_index;
        if (orderIndex === undefined) {
            const { rows: maxRows } = await query(
                'SELECT MAX(order_index) as max_order FROM procedure_steps WHERE procedure_id = $1',
                [procedureId]
            );
            orderIndex = ((maxRows[0]?.max_order as number) ?? -1) + 1;
        }

        const { rows: inserted } = await query<{ id: number }>(
            `INSERT INTO procedure_steps (procedure_id, order_index, title, instructions)
             VALUES ($1, $2, $3, $4) RETURNING id`,
            [procedureId, orderIndex, input.title ?? null, input.instructions ?? null]
        );

        const { rows: createdRows } = await query(
            `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.id = $1`,
            [inserted[0].id]
        );

        return NextResponse.json({ success: true, data: createdRows[0] }, { status: 201 });
    } catch (error) {
        return handleError(error, 'Failed to create procedure step');
    }
}

export async function updateProcedureStep(request: NextRequest, slugOrId: string, stepId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        const sid = parseNumericId(stepId);
        if (procedureId == null || sid == null) {
            return NextResponse.json({ success: false, error: 'Invalid step ID' }, { status: 400 });
        }

        const { rows: existingRows } = await query(
            'SELECT * FROM procedure_steps WHERE id = $1 AND procedure_id = $2',
            [sid, procedureId]
        );
        const existing = existingRows[0] as Record<string, unknown> | undefined;
        if (!existing) {
            return NextResponse.json({ success: false, error: 'Step not found' }, { status: 404 });
        }

        const contentType = request.headers.get('content-type') ?? '';
        let input: {
            title?: string | null;
            instructions?: string | null;
            order_index?: number;
            remove_image?: unknown;
        };

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const uploadedImage = form.get('image');
            if (uploadedImage instanceof File && uploadedImage.size > 0) {
                return NextResponse.json(
                    { success: false, error: 'Direct step image upload not migrated yet.' },
                    { status: 501 }
                );
            }

            input = {
                title: parseFormValue(form.get('title')) ?? undefined,
                instructions: parseFormValue(form.get('instructions')) ?? undefined,
                order_index: parseFormValue(form.get('order_index'))
                    ? Number.parseInt(String(form.get('order_index')), 10)
                    : undefined,
                remove_image: parseFormValue(form.get('remove_image')),
            };
        } else {
            input = procedureStepUpdateSchema.parse(await request.json());
        }

        const title =
            input.title !== undefined
                ? String(input.title).trim() || null
                : (existing.title as string | null);
        const instructions =
            input.instructions !== undefined
                ? String(input.instructions).trim() || null
                : (existing.instructions as string | null);
        const orderIndex =
            input.order_index !== undefined ? input.order_index : (existing.order_index as number);

        let imageId = existing.image_id;
        if (input.remove_image === 'true' || input.remove_image === true) {
            imageId = null;
        }

        await query(
            `UPDATE procedure_steps
             SET title = $1, instructions = $2, order_index = $3, image_id = $4, updated_at = CURRENT_TIMESTAMP
             WHERE id = $5`,
            [title, instructions, orderIndex, imageId, sid]
        );

        const { rows } = await query(
            `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.id = $1`,
            [sid]
        );

        return NextResponse.json({ success: true, data: rows[0] });
    } catch (error) {
        return handleError(error, 'Failed to update procedure step');
    }
}

export async function deleteProcedureStep(request: NextRequest, slugOrId: string, stepId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        const sid = parseNumericId(stepId);
        if (procedureId == null || sid == null) {
            return NextResponse.json({ success: false, error: 'Invalid step ID' }, { status: 400 });
        }

        const { rows: existingRows } = await query(
            `SELECT ps.*, i.filename as image_filename
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.id = $1 AND ps.procedure_id = $2`,
            [sid, procedureId]
        );
        const existing = existingRows[0] as Record<string, unknown> | undefined;
        if (!existing) {
            return NextResponse.json({ success: false, error: 'Step not found' }, { status: 404 });
        }

        const keepInGallery = request.nextUrl.searchParams.get('keep_in_gallery') === 'true';
        if (existing.image_id && !keepInGallery) {
            await query('DELETE FROM images WHERE id = $1', [existing.image_id]);
        }

        await query('DELETE FROM procedure_steps WHERE id = $1', [sid]);
        await query(
            `UPDATE procedure_steps
             SET order_index = (
                 SELECT COUNT(*) FROM procedure_steps ps2
                 WHERE ps2.procedure_id = procedure_steps.procedure_id
                 AND ps2.order_index < procedure_steps.order_index
             )
             WHERE procedure_id = $1`,
            [procedureId]
        );

        return NextResponse.json({
            success: true,
            data: { message: 'Step deleted successfully' },
        });
    } catch (error) {
        return handleError(error, 'Failed to delete procedure step');
    }
}

export async function saveProcedureStepsBulk(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const payload = procedureStepsBulkSchema.parse(await request.json());
        const { rows: procRows } = await query('SELECT id FROM procedures WHERE id = $1', [
            procedureId,
        ]);
        if (!procRows[0]) {
            return NextResponse.json(
                { success: false, error: 'Procedure not found' },
                { status: 404 }
            );
        }

        const { rows: existingSteps } = await query<{ id: number }>(
            'SELECT id FROM procedure_steps WHERE procedure_id = $1',
            [procedureId]
        );

        const existingIds = new Set(existingSteps.map((step) => step.id));
        const incomingIds = new Set(
            payload.steps.filter((step) => step.id != null).map((step) => step.id as number)
        );

        for (const step of existingSteps) {
            if (!incomingIds.has(step.id)) {
                await query('DELETE FROM procedure_steps WHERE id = $1', [step.id]);
            }
        }

        for (let index = 0; index < payload.steps.length; index++) {
            const step = payload.steps[index];
            if (step.id != null && existingIds.has(step.id)) {
                await query(
                    `UPDATE procedure_steps
                     SET order_index = $1, title = $2, instructions = $3, updated_at = CURRENT_TIMESTAMP
                     WHERE id = $4`,
                    [index, step.title ?? null, step.instructions ?? null, step.id]
                );
            } else {
                await query(
                    `INSERT INTO procedure_steps (procedure_id, order_index, title, instructions)
                     VALUES ($1, $2, $3, $4)`,
                    [procedureId, index, step.title ?? null, step.instructions ?? null]
                );
            }
        }

        const { rows } = await query(
            `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.procedure_id = $1
             ORDER BY ps.order_index ASC`,
            [procedureId]
        );

        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        return handleError(error, 'Failed to save procedure steps');
    }
}

export async function reorderProcedureSteps(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const payload = reorderStepsSchema.parse(await request.json());
        for (let index = 0; index < payload.step_ids.length; index++) {
            await query(
                'UPDATE procedure_steps SET order_index = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND procedure_id = $3',
                [index, payload.step_ids[index], procedureId]
            );
        }

        const { rows } = await query(
            `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.procedure_id = $1
             ORDER BY ps.order_index ASC`,
            [procedureId]
        );

        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        return handleError(error, 'Failed to reorder procedure steps');
    }
}
