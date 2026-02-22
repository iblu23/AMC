import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage, verifyToken } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            updates?: Array<{ id: number; price: number }>;
        };

        if (!Array.isArray(body.updates) || body.updates.length === 0) {
            return error('Updates array is required', 400);
        }

        const user = verifyToken(request.headers.get('authorization'));

        for (const { id, price } of body.updates) {
            const { rows } = await query<{ price: number }>('SELECT price FROM procedures WHERE id = $1', [id]);
            if (rows[0] && rows[0].price !== parseFloat(String(price))) {
                await query(
                    'INSERT INTO price_history (procedure_id, old_price, new_price, changed_by) VALUES ($1, $2, $3, $4)',
                    [id, rows[0].price, parseFloat(String(price)), user?.id || null]
                );
                await query(
                    'UPDATE procedures SET price = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                    [parseFloat(String(price)), id]
                );
            }
        }

        return success({ message: `Updated ${body.updates.length} procedure prices` });
    } catch (e) {
        console.error('Error bulk updating prices:', e);
        return error('Failed to bulk update prices', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
