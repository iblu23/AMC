import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { requireAdmin } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const generateSlug = (name: string) =>
    name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ł/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

function toBool(value: unknown, fallback: boolean): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
        if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    }
    return fallback;
}

function getPgCode(err: unknown): string | undefined {
    if (typeof err === 'object' && err !== null && 'code' in err) {
        const code = (err as { code?: unknown }).code;
        if (typeof code === 'string') return code;
    }
    return undefined;
}

type CategoryCreatePayload = {
    name: string;
    description: string | null;
    orderIndex: number;
    isActive: boolean;
    iconUrl: string | null;
    imageUrl: string | null;
};

async function parseCreatePayload(
    request: NextRequest
): Promise<{ ok: true; payload: CategoryCreatePayload } | { ok: false; response: Response }> {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        const icon = form.get('icon');
        const background = form.get('background');

        let iconUrl: string | null = null;
        let imageUrl: string | null = null;

        if (icon instanceof File && icon.size > 0) {
            const processedIcon = await processUploadedImage(icon);
            iconUrl = processedIcon.webpUrl;
        }

        if (background instanceof File && background.size > 0) {
            const processedBackground = await processUploadedImage(background);
            imageUrl = processedBackground.webpUrl;
        }

        const iconUrlFromForm = String(form.get('icon_url') ?? '').trim();
        const imageUrlFromForm = String(
            form.get('background_image_url') ?? form.get('image_url') ?? ''
        ).trim();

        return {
            ok: true,
            payload: {
                name: String(form.get('name') ?? '').trim(),
                description: String(form.get('description') ?? '').trim() || null,
                orderIndex: Number.parseInt(String(form.get('order_index') ?? '0'), 10) || 0,
                isActive: toBool(form.get('is_active'), true),
                iconUrl: iconUrl || iconUrlFromForm || null,
                imageUrl: imageUrl || imageUrlFromForm || null,
            },
        };
    }

    const body = (await request.json()) as {
        name?: string;
        description?: string;
        order_index?: number;
        is_active?: boolean | number | string;
    };

    return {
        ok: true,
        payload: {
            name: String(body.name ?? '').trim(),
            description: String(body.description ?? '').trim() || null,
            orderIndex: Number.isFinite(Number(body.order_index)) ? Number(body.order_index) : 0,
            isActive: toBool(body.is_active, true),
            iconUrl: null,
            imageUrl: null,
        },
    };
}

type CategoryRow = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    icon_url: string | null;
    image_url: string | null;
    order_index: number;
    is_active: number;
    created_at: Date;
    updated_at: Date;
};

function transformCategoryRow(row: CategoryRow): Record<string, unknown> {
    return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        icon_url: row.icon_url,
        background_image_url: row.image_url, // Map image_url to background_image_url for frontend
        order_index: row.order_index,
        is_active: row.is_active === 1,
        created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
        updated_at: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
    };
}

export async function GET(request: NextRequest) {
    try {
        const activeOnlyParam =
            request.nextUrl.searchParams.get('activeOnly') ??
            request.nextUrl.searchParams.get('active_only') ??
            'false';

        let sql = 'SELECT * FROM procedure_categories';
        if (activeOnlyParam === 'true') {
            sql += ' WHERE is_active = 1';
        }
        sql += ' ORDER BY order_index ASC, name ASC';

        const { rows } = await query<CategoryRow>(sql);
        const transformed = rows.map(transformCategoryRow);
        return success(transformed);
    } catch (e) {
        log.error('Error fetching procedure categories', {
            route: '/api/procedure-categories',
            error: e,
        });
        return error('Failed to fetch categories', 500);
    }
}

export async function POST(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const parsed = await parseCreatePayload(request);
        if (!parsed.ok) return parsed.response;

        const { payload } = parsed;
        if (!payload.name) {
            return error('Name is required', 400);
        }

        const slug = generateSlug(payload.name);

        const { rows } = await query(
            `INSERT INTO procedure_categories (name, slug, description, icon_url, image_url, order_index, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                payload.name,
                slug,
                payload.description,
                payload.iconUrl,
                payload.imageUrl,
                payload.orderIndex,
                payload.isActive ? 1 : 0,
            ]
        );

        return Response.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (e) {
        if (e instanceof UnsupportedImageFormatError) {
            return error(e.message, 415);
        }
        if (e instanceof ImageUploadValidationError) {
            return error(e.message, 400);
        }
        log.error('Error creating procedure category', {
            route: '/api/procedure-categories',
            error: e,
        });
        if (getPgCode(e) === '23505') {
            return error('Category with this name already exists', 400);
        }
        return error('Failed to create category', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
