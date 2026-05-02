import { log } from '@/lib/logger';
import { NextRequest } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { db, success, error } from '@/db/drizzle';
import { procedureCategories } from '@/db/schema';
import { requireAdmin } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { toApiRow } from '../_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { invalidateProceduresContent } from '@/lib/cache/invalidation';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

function parseId(input: string): number {
    const parsed = Number.parseInt(input, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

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

async function GETHandler(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const categoryId = parseId(id);

        const [row] = await db
            .select()
            .from(procedureCategories)
            .where(eq(procedureCategories.id, categoryId));

        if (!row) {
            return error('Category not found', 404);
        }

        return success(toApiRow(row));
    } catch (e) {
        log.error('Error fetching procedure category', {
            error: e,
            route: '/api/procedure-categories/[id]',
        });
        return error('Failed to fetch category', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedure-categories/[id]' });

async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const categoryId = parseId(id);

        const [existing] = await db
            .select()
            .from(procedureCategories)
            .where(eq(procedureCategories.id, categoryId));

        if (!existing) {
            return error('Category not found', 404);
        }

        const body = (await request.json()) as {
            name?: string;
            description?: string;
            order_index?: number;
            is_active?: boolean | number | string;
        };

        const name = body.name !== undefined ? String(body.name).trim() : existing.name;
        const description =
            body.description !== undefined
                ? String(body.description).trim() || null
                : existing.description;
        const orderIndex =
            body.order_index !== undefined && Number.isFinite(Number(body.order_index))
                ? Number(body.order_index)
                : existing.orderIndex;
        const isActive =
            body.is_active !== undefined
                ? toBool(body.is_active, Boolean(existing.isActive))
                : Boolean(existing.isActive);

        const [updated] = await db
            .update(procedureCategories)
            .set({
                name,
                description,
                orderIndex,
                isActive: isActive ? 1 : 0,
                updatedAt: sql`CURRENT_TIMESTAMP`,
            })
            .where(eq(procedureCategories.id, categoryId))
            .returning();

        invalidateProceduresContent();
        return success(toApiRow(updated));
    } catch (e) {
        log.error('Error updating procedure category', {
            error: e,
            route: '/api/procedure-categories/[id]',
        });
        if (getPgCode(e) === '23505') {
            return error('Category with this name already exists', 400);
        }
        return error('Failed to update category', 500);
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/procedure-categories/[id]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const categoryId = parseId(id);

        const [existing] = await db
            .select({ id: procedureCategories.id })
            .from(procedureCategories)
            .where(eq(procedureCategories.id, categoryId));

        if (!existing) {
            return error('Category not found', 404);
        }

        await db.delete(procedureCategories).where(eq(procedureCategories.id, categoryId));
        invalidateProceduresContent();
        return success({ message: 'Category deleted successfully' });
    } catch (e) {
        log.error('Error deleting procedure category', {
            error: e,
            route: '/api/procedure-categories/[id]',
        });
        return error('Failed to delete category', 500);
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/procedure-categories/[id]' });

export const POST = methodNotAllowed('POST');
