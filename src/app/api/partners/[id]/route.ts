import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { requireAdmin } from '../auth';
import { partners } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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

async function GETHandler(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const row = (
        await db
            .select()
            .from(partners)
            .where(eq(partners.id, Number(id)))
            .limit(1)
    )[0];
    if (!row) return error('Not found', 404);
    return success(toApiRow(row));
}

export const GET = withErrorHandling(GETHandler, { route: '/api/partners/[id]' });

// ─── PUT ──────────────────────────────────────────────────────────────────────

async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const pid = Number(id);

    const existing = (await db.select().from(partners).where(eq(partners.id, pid)).limit(1))[0];
    if (!existing) return error('Not found', 404);

    const body = (await request.json()) as Record<string, unknown>;

    const name = body.name !== undefined ? String(body.name).trim() : existing.name;
    const logoUrl = body.logo_url !== undefined ? String(body.logo_url).trim() : existing.logoUrl;
    const logoAlt =
        body.logo_alt !== undefined
            ? body.logo_alt
                ? String(body.logo_alt).trim()
                : null
            : existing.logoAlt;
    const websiteUrl =
        body.website_url !== undefined
            ? body.website_url
                ? String(body.website_url).trim()
                : null
            : existing.websiteUrl;
    const isActive = body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.isActive;
    const orderIndex =
        body.order_index !== undefined ? Number(body.order_index) : existing.orderIndex;

    if (!name) return error('name is required', 400);
    if (!logoUrl) return error('logo_url is required', 400);

    const [updated] = await db
        .update(partners)
        .set({ name, logoUrl, logoAlt, websiteUrl, isActive, orderIndex, updatedAt: new Date() })
        .where(eq(partners.id, pid))
        .returning();

    log.info('Partner updated', { id: updated.id });
    return success(toApiRow(updated));
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/partners/[id]' });

// ─── DELETE ───────────────────────────────────────────────────────────────────

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const pid = Number(id);

    const existing = (
        await db.select({ id: partners.id }).from(partners).where(eq(partners.id, pid)).limit(1)
    )[0];
    if (!existing) return error('Not found', 404);

    await db.delete(partners).where(eq(partners.id, pid));
    log.info('Partner deleted', { id: pid });
    return success({ deleted: pid });
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/partners/[id]' });

export const POST = methodNotAllowed('POST');
export const PATCH = methodNotAllowed('PATCH');
