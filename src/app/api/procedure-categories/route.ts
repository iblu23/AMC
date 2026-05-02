import { NextRequest } from 'next/server';
import { eq, asc } from 'drizzle-orm';
import { db, success, error } from '@/db/drizzle';
import { procedureCategories } from '@/db/schema';
import { log } from '@/lib/logger';
import { toApiRow } from './_lib';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { requireAdmin } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { applySemiStaticContentCaching } from '@/lib/cache/cachingStrategyAdapter';
import { PRICE_LIST_CACHE_CONFIG } from '@/server/services/priceListOrchestratorService';
import { recordCacheOutcome } from '@/server/observability/priceListObservability';
import { invalidateProceduresContent } from '@/lib/cache/invalidation';
export const runtime = 'nodejs';

/**
 * Performance Orchestrator — TIER 2 (Semi-static taxonomy)
 *
 * Categories change in admin occasionally; browsers/CDN must never hold
 * `immutable` payloads (stale ghosts after deletes). Semi-static ISR + admin
 * `invalidateProceduresContent()` keeps `/zabiegi` client refetches aligned
 * with the database.
 */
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

async function GETHandler(request: NextRequest) {
    const startedAt = Date.now();
    const requestId = request.headers.get('x-request-id') ?? undefined;

    try {
        const activeOnlyParam =
            request.nextUrl.searchParams.get('activeOnly') ??
            request.nextUrl.searchParams.get('active_only') ??
            'false';

        const activeOnly = activeOnlyParam === 'true';
        const condition = activeOnly ? eq(procedureCategories.isActive, 1) : undefined;

        const rows = await db
            .select()
            .from(procedureCategories)
            .where(condition)
            .orderBy(asc(procedureCategories.orderIndex), asc(procedureCategories.name));

        const response = success(rows.map(toApiRow));

        applySemiStaticContentCaching(response, {
            revalidateSeconds: PRICE_LIST_CACHE_CONFIG.PROCEDURE_CATEGORIES.revalidateSeconds,
            browserMaxAgeSeconds: 300,
            staleWhileRevalidateSeconds: 600,
            tag: PRICE_LIST_CACHE_CONFIG.PROCEDURE_CATEGORIES.tag,
            vary: 'Accept-Language, Accept-Encoding',
        });

        recordCacheOutcome({
            tier: 'procedure-categories',
            // The handler always performs a DB read, but the downstream CDN
            // will store the response for up to a year — so from the end-to-
            // end perspective subsequent edge hits never reach us. We tag
            // the origin-hit path as `miss` so cache-hit ratio in dashboards
            // reflects *origin* pressure, not CDN behaviour.
            outcome: 'miss',
            durationMs: Date.now() - startedAt,
            requestId,
        });

        return response;
    } catch (e) {
        log.error('Error fetching procedure categories', {
            route: '/api/procedure-categories',
            error: e,
        });
        recordCacheOutcome({
            tier: 'procedure-categories',
            outcome: 'error',
            durationMs: Date.now() - startedAt,
            requestId,
        });
        return error('Failed to fetch categories', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedure-categories' });

async function POSTHandler(request: NextRequest) {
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

        const [row] = await db
            .insert(procedureCategories)
            .values({
                name: payload.name,
                slug,
                description: payload.description,
                iconUrl: payload.iconUrl,
                backgroundImageUrl: payload.imageUrl,
                orderIndex: payload.orderIndex,
                isActive: payload.isActive ? 1 : 0,
            })
            .returning();

        invalidateProceduresContent();
        return Response.json({ success: true, data: toApiRow(row) }, { status: 201 });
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

export const POST = withErrorHandling(POSTHandler, { route: '/api/procedure-categories' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
