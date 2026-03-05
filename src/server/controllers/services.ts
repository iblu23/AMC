import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { requireServicesManage } from '@/app/api/services/auth';
import {
    createServiceInService,
    deleteServiceInService,
    getServiceInService,
    listServiceCategoriesInService,
    listServicesInService,
    ServicesDomainError,
    updateServiceInService,
} from '@/server/services/servicesService';
import {
    serviceCreateSchema,
    servicesListQuerySchema,
    serviceUpdateSchema,
} from '@/server/validators/services';

function unsupportedUploadResponse(entity: 'service' | 'news' = 'service') {
    return NextResponse.json(
        {
            success: false,
            error: `Direct ${entity} image upload is not migrated yet. Upload image first and pass image_url.`,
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

    if (error instanceof ServicesDomainError) {
        return NextResponse.json(
            { success: false, error: error.message },
            { status: error.statusCode }
        );
    }

    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}

async function parseCreatePayload(request: NextRequest) {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        const uploadedImage = form.get('image');
        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            throw unsupportedUploadResponse('service');
        }

        return serviceCreateSchema.parse({
            name: parseFormValue(form.get('name')),
            description: parseFormValue(form.get('description')) ?? null,
            duration_minutes: parseFormValue(form.get('duration_minutes')),
            price: parseFormValue(form.get('price')),
            category: parseFormValue(form.get('category')) ?? null,
            requires_consultation: parseFormValue(form.get('requires_consultation')),
            image_url: parseFormValue(form.get('image_url')) ?? null,
        });
    }

    const body = await request.json();
    return serviceCreateSchema.parse(body);
}

async function parseUpdatePayload(request: NextRequest) {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        const uploadedImage = form.get('image');
        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            throw unsupportedUploadResponse('service');
        }

        return serviceUpdateSchema.parse({
            name: parseFormValue(form.get('name')),
            description: parseFormValue(form.get('description')),
            duration_minutes: parseFormValue(form.get('duration_minutes')),
            price: parseFormValue(form.get('price')),
            category: parseFormValue(form.get('category')),
            is_active: parseFormValue(form.get('is_active')),
            requires_consultation: parseFormValue(form.get('requires_consultation')),
            image_url: parseFormValue(form.get('image_url')),
        });
    }

    const body = await request.json();
    return serviceUpdateSchema.parse(body);
}

export async function listServices(request: NextRequest) {
    try {
        const url = new URL(request.url);
        const query = servicesListQuerySchema.parse({
            lang: url.searchParams.get('lang') ?? undefined,
            category: url.searchParams.get('category') ?? undefined,
            active_only: url.searchParams.get('active_only') ?? undefined,
        });

        const result = await listServicesInService({
            activeOnly: query.active_only == null ? true : query.active_only === 'true',
            category: query.category,
            lang: query.lang,
        });

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof NextResponse) return error;
        return handleError(error, 'Failed to fetch services');
    }
}

export async function createService(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const payload = await parseCreatePayload(request);
        const result = await createServiceInService(payload);
        return NextResponse.json({ success: true, data: result }, { status: 201 });
    } catch (error) {
        if (error instanceof NextResponse) return error;
        return handleError(error, 'Failed to create service');
    }
}

export async function getService(request: NextRequest, slug: string) {
    try {
        const url = new URL(request.url);
        const result = await getServiceInService(slug, url.searchParams.get('lang') ?? undefined);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch service');
    }
}

export async function updateService(request: NextRequest, slug: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const payload = await parseUpdatePayload(request);
        const result = await updateServiceInService(slug, payload);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof NextResponse) return error;
        return handleError(error, 'Failed to update service');
    }
}

export async function removeService(request: NextRequest, slug: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        await deleteServiceInService(slug);
        return NextResponse.json({
            success: true,
            data: { message: 'Service deleted successfully' },
        });
    } catch (error) {
        return handleError(error, 'Failed to delete service');
    }
}

export async function listServiceCategories() {
    try {
        const result = await listServiceCategoriesInService();
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch categories');
    }
}
