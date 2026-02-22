import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    try {
        const { slugOrId } = await params;
        const procId = Number.parseInt(slugOrId, 10);

        if (Number.isNaN(procId)) {
            return error('Invalid procedure ID', 400);
        }

        const { rows } = await query(
            `SELECT ph.*, au.name as changed_by_name
             FROM price_history ph
             LEFT JOIN admin_users au ON ph.changed_by = au.id
             WHERE ph.procedure_id = $1
             ORDER BY ph.changed_at DESC
             LIMIT 50`,
            [procId]
        );

        return success(rows);
    } catch (e) {
        console.error('Error fetching price history:', e);
        return error('Failed to fetch price history', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
