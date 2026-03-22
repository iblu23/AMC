import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { specialties } from '@/db/schema';
import { log } from '@/lib/logger';
import { asc, eq } from 'drizzle-orm';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { requireSettingsAdmin } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const specialtySelect = {
    id: specialties.id,
    label_key: specialties.labelKey,
    image_url: specialties.imageUrl,
    panel_image_url: specialties.panelImageUrl,
    order_index: specialties.orderIndex,
    is_active: specialties.isActive,
    created_at: specialties.createdAt,
    updated_at: specialties.updatedAt,
};

async function GETHandler(request: NextRequest) {
    try {
        const activeOnly = request.nextUrl.searchParams.get('active_only') ?? 'true';
        const rows =
            activeOnly === 'true'
                ? await db
                      .select(specialtySelect)
                      .from(specialties)
                      .where(eq(specialties.isActive, 1))
                      .orderBy(asc(specialties.orderIndex))
                : await db
                      .select(specialtySelect)
                      .from(specialties)
                      .orderBy(asc(specialties.orderIndex));
        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        log.error('Error fetching specialties', {
            route: '/api/specialties',
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to fetch specialties' },
            { status: 500 }
        );
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/specialties' });

async function POSTHandler(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const contentType = request.headers.get('content-type') ?? '';
        const isFormData = contentType.includes('multipart/form-data');

        let labelKey = '';
        let orderIndex = 0;
        let isActive = 1;
        let panelImageUrl: string | null = null;
        let imageUrl: string | null = null;

        if (isFormData) {
            const form = await request.formData();
            labelKey = String(form.get('label_key') ?? '');
            orderIndex = Number.parseInt(String(form.get('order_index') ?? '0'), 10) || 0;
            isActive = String(form.get('is_active') ?? '1') === '0' ? 0 : 1;
            panelImageUrl = (form.get('panel_image_url') as string | null) ?? null;
            imageUrl = (form.get('image_url') as string | null) ?? null;

            const uploadedImage = form.get('image');
            if (uploadedImage instanceof File && uploadedImage.size > 0) {
                const processed = await processUploadedImage(uploadedImage);
                imageUrl = processed.webpUrl;
            }
        } else {
            const body = (await request.json()) as {
                label_key?: string;
                order_index?: number;
                is_active?: boolean | number;
                panel_image_url?: string;
                image_url?: string;
            };
            labelKey = body.label_key ?? '';
            orderIndex = body.order_index ?? 0;
            isActive = body.is_active === false || body.is_active === 0 ? 0 : 1;
            panelImageUrl = body.panel_image_url ?? null;
            imageUrl = body.image_url ?? null;
        }

        if (!labelKey) {
            return NextResponse.json(
                { success: false, error: 'label_key is required' },
                { status: 400 }
            );
        }

        const rows = await db
            .insert(specialties)
            .values({
                labelKey,
                imageUrl,
                orderIndex,
                isActive,
                panelImageUrl,
            })
            .returning(specialtySelect);

        return NextResponse.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (error) {
        if (error instanceof UnsupportedImageFormatError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 415 });
        }
        if (error instanceof ImageUploadValidationError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 400 });
        }
        log.error('Error creating specialty', {
            route: '/api/specialties',
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to create specialty' },
            { status: 500 }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/specialties' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
