import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

type ServiceRow = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    duration_minutes: number;
    price: number;
    category: string | null;
    image_url: string | null;
    is_active: number | boolean;
    requires_consultation: number | boolean;
};

type ServiceUpdatePayload = {
    name?: string;
    description?: string | null;
    durationMinutes?: number;
    price?: number;
    category?: string | null;
    isActive?: boolean;
    requiresConsultation?: boolean;
    imageUrl?: string | null;
};

function parseRouteId(slug: string): number {
    const parsed = Number.parseInt(slug, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

function toBool(input: unknown): boolean {
    if (typeof input === 'boolean') return input;
    if (typeof input === 'number') return input !== 0;
    if (typeof input === 'string') {
        const normalized = input.trim().toLowerCase();
        return normalized === 'true' || normalized === '1' || normalized === 'yes';
    }
    return false;
}

async function loadServiceBySlugOrId(slug: string): Promise<ServiceRow | null> {
    const { rows } = await query<ServiceRow>('SELECT * FROM services WHERE slug = $1 OR id = $2', [
        slug,
        parseRouteId(slug),
    ]);
    return rows[0] ?? null;
}

async function parseUpdatePayload(request: NextRequest): Promise<
    | { ok: true; payload: ServiceUpdatePayload }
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
                        error: 'Direct service image upload is not migrated yet. Upload image first and pass image_url.',
                    },
                    { status: 501 }
                ),
            };
        }

        const payload: ServiceUpdatePayload = {};
        const name = form.get('name');
        const description = form.get('description');
        const duration = form.get('duration_minutes');
        const price = form.get('price');
        const category = form.get('category');
        const isActive = form.get('is_active');
        const requiresConsultation = form.get('requires_consultation');
        const imageUrl = form.get('image_url');

        if (name !== null) payload.name = String(name).trim();
        if (description !== null) payload.description = String(description).trim() || null;
        if (duration !== null) {
            const parsedDuration = Number.parseInt(String(duration), 10);
            if (Number.isNaN(parsedDuration) || parsedDuration <= 0) {
                return {
                    ok: false,
                    response: error('duration_minutes must be a positive integer', 400),
                };
            }
            payload.durationMinutes = parsedDuration;
        }
        if (price !== null) {
            const parsedPrice = Number.parseFloat(String(price));
            if (!Number.isFinite(parsedPrice)) {
                return {
                    ok: false,
                    response: error('price must be a valid number', 400),
                };
            }
            payload.price = parsedPrice;
        }
        if (category !== null) payload.category = String(category).trim() || null;
        if (isActive !== null) payload.isActive = toBool(isActive);
        if (requiresConsultation !== null) {
            payload.requiresConsultation = toBool(requiresConsultation);
        }
        if (imageUrl !== null) payload.imageUrl = String(imageUrl).trim() || null;

        return { ok: true, payload };
    }

    const body = (await request.json()) as {
        name?: string;
        description?: string;
        duration_minutes?: number;
        price?: number;
        category?: string;
        is_active?: boolean | number | string;
        requires_consultation?: boolean | number | string;
        image_url?: string;
    };

    const payload: ServiceUpdatePayload = {};

    if (body.name !== undefined) payload.name = String(body.name).trim();
    if (body.description !== undefined) payload.description = String(body.description).trim() || null;
    if (body.duration_minutes !== undefined) {
        const parsedDuration = Number(body.duration_minutes);
        if (!Number.isInteger(parsedDuration) || parsedDuration <= 0) {
            return { ok: false, response: error('duration_minutes must be a positive integer', 400) };
        }
        payload.durationMinutes = parsedDuration;
    }
    if (body.price !== undefined) {
        const parsedPrice = Number(body.price);
        if (!Number.isFinite(parsedPrice)) {
            return { ok: false, response: error('price must be a valid number', 400) };
        }
        payload.price = parsedPrice;
    }
    if (body.category !== undefined) payload.category = String(body.category).trim() || null;
    if (body.is_active !== undefined) payload.isActive = toBool(body.is_active);
    if (body.requires_consultation !== undefined) {
        payload.requiresConsultation = toBool(body.requires_consultation);
    }
    if (body.image_url !== undefined) payload.imageUrl = String(body.image_url).trim() || null;

    return { ok: true, payload };
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        const service = await loadServiceBySlugOrId(slug);

        if (!service) {
            return error('Service not found', 404);
        }

        const lang = request.nextUrl.searchParams.get('lang');
        if (lang && lang !== 'pl') {
            const { rows: translations } = await query<{ field_name: string; value: string }>(
                `SELECT field_name, value
                 FROM content_translations
                 WHERE entity_type = 'services' AND lang = $1 AND entity_id = $2`,
                [lang, service.id]
            );

            if (translations.length > 0) {
                const translatedFields: Record<string, string> = {};
                for (const translation of translations) {
                    if (translation.value) {
                        translatedFields[translation.field_name] = translation.value;
                    }
                }
                return success({ ...service, ...translatedFields });
            }
        }

        return success(service);
    } catch (e) {
        console.error('Error fetching service:', e);
        return error('Failed to fetch service', 500);
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slug } = await params;
        const existing = await loadServiceBySlugOrId(slug);
        if (!existing) {
            return error('Service not found', 404);
        }

        const parsed = await parseUpdatePayload(request);
        if (!parsed.ok) return parsed.response;

        const { payload } = parsed;
        const name = payload.name ?? existing.name;

        await query(
            `UPDATE services
             SET name = $1,
                 description = $2,
                 duration_minutes = $3,
                 price = $4,
                 category = $5,
                 image_url = $6,
                 is_active = $7,
                 requires_consultation = $8,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $9`,
            [
                name,
                payload.description !== undefined ? payload.description : existing.description,
                payload.durationMinutes ?? existing.duration_minutes,
                payload.price ?? existing.price,
                payload.category !== undefined ? payload.category : existing.category,
                payload.imageUrl !== undefined ? payload.imageUrl : existing.image_url,
                payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : existing.is_active,
                payload.requiresConsultation !== undefined
                    ? payload.requiresConsultation
                        ? 1
                        : 0
                    : existing.requires_consultation,
                existing.id,
            ]
        );

        const { rows } = await query<ServiceRow>('SELECT * FROM services WHERE id = $1', [existing.id]);
        return success(rows[0]);
    } catch (e) {
        console.error('Error updating service:', e);
        return error('Failed to update service', 500);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slug } = await params;
        const existing = await loadServiceBySlugOrId(slug);
        if (!existing) {
            return error('Service not found', 404);
        }

        await query('DELETE FROM services WHERE id = $1', [existing.id]);
        return success({ message: 'Service deleted successfully' });
    } catch (e) {
        console.error('Error deleting service:', e);
        return error('Failed to delete service', 500);
    }
}

export const POST = methodNotAllowed('POST');
