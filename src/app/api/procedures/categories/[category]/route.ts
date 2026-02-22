import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ category: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { category } = await params;
        const subcategory = request.nextUrl.searchParams.get('subcategory');

        if (!category) {
            return error('Category is required', 400);
        }

        let whereClause = 'category = $1';
        const queryParams: unknown[] = [decodeURIComponent(category)];

        if (subcategory) {
            whereClause += ' AND subcategory = $2';
            queryParams.push(decodeURIComponent(subcategory));
        }

        const { rows } = await query(
            `SELECT id FROM procedures WHERE ${whereClause}`,
            queryParams
        );

        if (rows.length === 0) {
            return error('No procedures found in this category', 404);
        }

        await query(`DELETE FROM procedures WHERE ${whereClause}`, queryParams);
        return success({ message: `Deleted ${rows.length} procedures from category` });
    } catch (e) {
        console.error('Error deleting category:', e);
        return error('Failed to delete category', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
