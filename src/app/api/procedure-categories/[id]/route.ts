import { log } from '@/lib/logger';
import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { requireAdmin } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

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

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const categoryId = parseId(id);

        const { rows } = await query<CategoryRow>(
            'SELECT * FROM procedure_categories WHERE id = $1',
            [categoryId]
        );
        if (!rows[0]) {
            return error('Category not found', 404);
        }

        return success(transformCategoryRow(rows[0]));
    } catch (e) {
        log.error('Error fetching procedure category', {
            error: e,
            route: '/api/procedure-categories/[id]',
        });
        return error('Failed to fetch category', 500);
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const categoryId = parseId(id);

        const { rows: existingRows } = await query(
            'SELECT * FROM procedure_categories WHERE id = $1',
            [categoryId]
        );
        const existing = existingRows[0] as
            | {
                  name: string;
                  description: string | null;
                  order_index: number;
                  is_active: number | boolean;
              }
            | undefined;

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
                : existing.order_index;
        const isActive =
            body.is_active !== undefined
                ? toBool(body.is_active, Boolean(existing.is_active))
                : Boolean(existing.is_active);

        await query(
            `UPDATE procedure_categories
             SET name = $1,
                 description = $2,
                 order_index = $3,
                 is_active = $4,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $5`,
            [name, description, orderIndex, isActive ? 1 : 0, categoryId]
        );

        const { rows } = await query<CategoryRow>(
            'SELECT * FROM procedure_categories WHERE id = $1',
            [categoryId]
        );
        return success(transformCategoryRow(rows[0]));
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

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const categoryId = parseId(id);

        const { rows } = await query('SELECT id FROM procedure_categories WHERE id = $1', [
            categoryId,
        ]);
        if (!rows[0]) {
            return error('Category not found', 404);
        }

        await query('DELETE FROM procedure_categories WHERE id = $1', [categoryId]);
        return success({ message: 'Category deleted successfully' });
    } catch (e) {
        log.error('Error deleting procedure category', {
            error: e,
            route: '/api/procedure-categories/[id]',
        });
        return error('Failed to delete category', 500);
    }
}

export const POST = methodNotAllowed('POST');
