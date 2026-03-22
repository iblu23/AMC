import { log } from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { specialties } from '@/db/schema';
import { eq } from 'drizzle-orm';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { requireSettingsAdmin } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

function toSpecialtyResponse(row: {
    id: number;
    labelKey: string;
    imageUrl: string | null;
    panelImageUrl: string | null;
    orderIndex: number;
    isActive: number;
    createdAt: Date;
    updatedAt: Date;
}) {
    return {
        id: row.id,
        label_key: row.labelKey,
        image_url: row.imageUrl,
        panel_image_url: row.panelImageUrl,
        order_index: row.orderIndex,
        is_active: row.isActive,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
    };
}

function parseIdOrNull(value: string): number | null {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? null : parsed;
}

async function GETHandler(_request: NextRequest, { params }: { params: { id: string } }) {
    try {
        const id = parseIdOrNull(params.id);
        if (id === null) {
            return NextResponse.json(
                { success: false, error: 'Specialty not found' },
                { status: 404 }
            );
        }

        const rows = await db.select().from(specialties).where(eq(specialties.id, id)).limit(1);
        if (!rows[0]) {
            return NextResponse.json(
                { success: false, error: 'Specialty not found' },
                { status: 404 }
            );
        }
        return NextResponse.json({ success: true, data: toSpecialtyResponse(rows[0]) });
    } catch (error) {
        log.error('Error fetching specialty', { error, route: '/api/specialties/[id]' });
        return NextResponse.json(
            { success: false, error: 'Failed to fetch specialty' },
            { status: 500 }
        );
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/specialties/[id]' });

async function PUTHandler(request: NextRequest, { params }: { params: { id: string } }) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const id = parseIdOrNull(params.id);
        if (id === null) {
            return NextResponse.json(
                { success: false, error: 'Specialty not found' },
                { status: 404 }
            );
        }

        const existingRows = await db
            .select()
            .from(specialties)
            .where(eq(specialties.id, id))
            .limit(1);
        const existing = existingRows[0];
        if (!existing) {
            return NextResponse.json(
                { success: false, error: 'Specialty not found' },
                { status: 404 }
            );
        }

        const contentType = request.headers.get('content-type') ?? '';
        const isFormData = contentType.includes('multipart/form-data');

        let labelKey = existing.labelKey;
        let orderIndex = existing.orderIndex;
        let isActive = existing.isActive;
        let panelImageUrl = existing.panelImageUrl;
        let imageUrl = existing.imageUrl;

        if (isFormData) {
            const form = await request.formData();
            const incomingLabelKey = form.get('label_key');
            const incomingOrderIndex = form.get('order_index');
            const incomingIsActive = form.get('is_active');
            const incomingPanelImageUrl = form.get('panel_image_url');
            const incomingImageUrl = form.get('image_url');

            if (incomingLabelKey !== null) labelKey = String(incomingLabelKey);
            if (incomingOrderIndex !== null)
                orderIndex = Number.parseInt(String(incomingOrderIndex), 10) || 0;
            if (incomingIsActive !== null) isActive = String(incomingIsActive) === '0' ? 0 : 1;
            if (incomingPanelImageUrl !== null) panelImageUrl = String(incomingPanelImageUrl);
            if (incomingImageUrl !== null) imageUrl = String(incomingImageUrl);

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

            if (body.label_key !== undefined) labelKey = body.label_key;
            if (body.order_index !== undefined) orderIndex = body.order_index;
            if (body.is_active !== undefined)
                isActive = body.is_active === false || body.is_active === 0 ? 0 : 1;
            if (body.panel_image_url !== undefined) panelImageUrl = body.panel_image_url;
            if (body.image_url !== undefined) imageUrl = body.image_url;
        }

        await db
            .update(specialties)
            .set({
                labelKey,
                imageUrl,
                orderIndex,
                isActive,
                panelImageUrl,
                updatedAt: new Date(),
            })
            .where(eq(specialties.id, id));

        const rows = await db.select().from(specialties).where(eq(specialties.id, id)).limit(1);
        return NextResponse.json({ success: true, data: toSpecialtyResponse(rows[0]) });
    } catch (error) {
        if (error instanceof UnsupportedImageFormatError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 415 });
        }
        if (error instanceof ImageUploadValidationError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 400 });
        }
        log.error('Error updating specialty', { error, route: '/api/specialties/[id]' });
        return NextResponse.json(
            { success: false, error: 'Failed to update specialty' },
            { status: 500 }
        );
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/specialties/[id]' });

async function DELETEHandler(request: NextRequest, { params }: { params: { id: string } }) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const id = parseIdOrNull(params.id);
        if (id === null) {
            return NextResponse.json(
                { success: false, error: 'Specialty not found' },
                { status: 404 }
            );
        }

        const rows = await db.select().from(specialties).where(eq(specialties.id, id)).limit(1);
        if (!rows[0]) {
            return NextResponse.json(
                { success: false, error: 'Specialty not found' },
                { status: 404 }
            );
        }

        await db.delete(specialties).where(eq(specialties.id, id));
        return NextResponse.json({ success: true, message: 'Specialty deleted successfully' });
    } catch (error) {
        log.error('Error deleting specialty', { error, route: '/api/specialties/[id]' });
        return NextResponse.json(
            { success: false, error: 'Failed to delete specialty' },
            { status: 500 }
        );
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/specialties/[id]' });

export const POST = methodNotAllowed('POST');
