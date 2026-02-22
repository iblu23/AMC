import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireSettingsAdmin } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const activeOnly = request.nextUrl.searchParams.get('active_only') ?? 'true';
        const whereClause = activeOnly === 'true' ? 'WHERE is_active = 1' : '';

        const { rows } = await query(`SELECT * FROM specialties ${whereClause} ORDER BY order_index ASC`);
        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching specialties:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch specialties' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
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
                return NextResponse.json(
                    { success: false, error: 'Direct specialty image upload not migrated yet. Upload image first and pass image_url.' },
                    { status: 501 }
                );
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
            return NextResponse.json({ success: false, error: 'label_key is required' }, { status: 400 });
        }

        const { rows } = await query(
            `INSERT INTO specialties (label_key, image_url, order_index, is_active, panel_image_url)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [labelKey, imageUrl, orderIndex, isActive, panelImageUrl]
        );

        return NextResponse.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (error) {
        console.error('Error creating specialty:', error);
        return NextResponse.json({ success: false, error: 'Failed to create specialty' }, { status: 500 });
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
