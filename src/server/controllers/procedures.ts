import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { verifyTokenFromRequest } from '@/server/services/authService';
import {
    deleteProcedureInService,
    getProcedureInService,
    listProceduresInService,
    ProceduresDomainError,
    updateProcedureInService,
} from '@/server/services/proceduresService';
import { procedureUpdateSchema } from '@/server/validators/procedures';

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
