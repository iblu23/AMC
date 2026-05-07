import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { requireAdmin } from './auth';
import { partners } from '@/db/schema';
import { asc, eq, inArray } from 'drizzle-orm';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function toApiRow(row: typeof partners.$inferSelect) {
    return {
        id: row.id,
        name: row.name,
        logo_url: row.logoUrl,
        logo_alt: row.logoAlt ?? null,
        website_url: row.websiteUrl ?? null,
        is_active: row.isActive,
        order_index: row.orderIndex,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
    };
}

// ─── GET ──────────────────────────────────────────────────────────────────────

async function GETHandler(request: NextRequest) {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit({ key: `partners:${clientIp}`, limit: 120, windowMs: 60_000 });
    if (!rateLimit.allowed) return error('Rate limit exceeded', 429);

    const { searchParams } = request.nextUrl;
    const all = searchParams.get('all') === 'true';

    const rows = await db
        .select()
        .from(partners)
        .where(all ? undefined : eq(partners.isActive, 1))
        .orderBy(asc(partners.orderIndex), asc(partners.id));

    return success({ partners: rows.map(toApiRow) });
}

export const GET = withErrorHandling(GETHandler, { route: '/api/partners' });

// ─── POST ─────────────────────────────────────────────────────────────────────

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;

    const name = String(body.name ?? '').trim();
    if (!name) return error('name is required', 400);

    const logoUrl = String(body.logo_url ?? '').trim();
    if (!logoUrl) return error('logo_url is required', 400);

    const logoAlt = body.logo_alt ? String(body.logo_alt).trim() : null;
    const websiteUrl = body.website_url ? String(body.website_url).trim() : null;
    const isActive = body.is_active === undefined ? 1 : body.is_active ? 1 : 0;
    const orderIndex = Number.isFinite(Number(body.order_index)) ? Number(body.order_index) : 0;

    const [created] = await db
        .insert(partners)
        .values({ name, logoUrl, logoAlt, websiteUrl, isActive, orderIndex })
        .returning();

    log.info('Partner created', { id: created.id, name: created.name });
    return Response.json({ success: true, data: toApiRow(created) }, { status: 201 });
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/partners' });

// ─── DELETE (bulk) ────────────────────────────────────────────────────────────

async function DELETEHandler(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const deleteAll = body.delete_all === true;

    if (deleteAll) {
        await db.delete(partners);
        log.info('All partners deleted');
        return success({ deleted: 'all' });
    }

    const ids = Array.isArray(body.ids)
        ? (body.ids as unknown[]).map(Number).filter((n) => Number.isFinite(n) && n > 0)
        : [];

    if (ids.length === 0) return error('ids array is required for bulk delete', 400);

    const deleted = await db
        .delete(partners)
        .where(inArray(partners.id, ids))
        .returning({ id: partners.id });

    log.info('Partners bulk deleted', { ids: deleted.map((r) => r.id) });
    return success({ deleted: deleted.map((r) => r.id) });
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/partners' });

export const PUT = methodNotAllowed('PUT');
export const PATCH = methodNotAllowed('PATCH');
