import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function DELETE(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as { ids?: number[] };

        if (!Array.isArray(body.ids) || body.ids.length === 0) {
            return error('IDs array is required', 400);
        }

        await query('DELETE FROM procedures WHERE id = ANY($1::int[])', [body.ids]);
        return success({ message: `Deleted ${body.ids.length} procedures` });
    } catch (e) {
        console.error('Error bulk deleting procedures:', e);
        return error('Failed to bulk delete procedures', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
