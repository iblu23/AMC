import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { specialties } from '@/db/schema';
import { log } from '@/lib/logger';
import { asc, eq } from 'drizzle-orm';
import { requireSettingsAdmin } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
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

async function PUTHandler(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            order?: Array<{ id: number; order_index: number }>;
        };
        if (!Array.isArray(body.order)) {
            return NextResponse.json(
                { success: false, error: 'order array is required' },
                { status: 400 }
            );
        }

        for (const item of body.order) {
            await db
                .update(specialties)
                .set({ orderIndex: item.order_index, updatedAt: new Date() })
                .where(eq(specialties.id, item.id));
        }

        const rows = await db
            .select(specialtySelect)
            .from(specialties)
            .orderBy(asc(specialties.orderIndex));
        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        log.error('Error reordering specialties', {
            route: '/api/specialties/reorder',
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to reorder specialties' },
            { status: 500 }
        );
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/specialties/reorder' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
