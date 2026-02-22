import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { PERMISSIONS, requirePermission } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_EDIT);
    if (!auth.allowed) return auth.response;
    const adminId = auth.user?.id;

    try {
        const body = await request.json();
        const { ids, password } = body as { ids?: number[]; password?: string };

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No bookings selected' },
                { status: 400 }
            );
        }
        if (!password) {
            return NextResponse.json(
                { success: false, error: 'Admin password is required for deletion' },
                { status: 401 }
            );
        }
        if (!adminId) {
            return NextResponse.json(
                { success: false, error: 'Admin authentication required' },
                { status: 401 }
            );
        }

        const { rows: adminRows } = await query<{ password_hash: string }>(
            'SELECT password_hash FROM admin_users WHERE id = $1',
            [adminId]
        );
        if (!adminRows[0]) {
            return NextResponse.json(
                { success: false, error: 'Admin user not found' },
                { status: 404 }
            );
        }

        const isValid = await bcrypt.compare(password, adminRows[0].password_hash);
        if (!isValid) {
            return NextResponse.json(
                { success: false, error: 'Invalid admin password' },
                { status: 403 }
            );
        }

        const normalizedIds = ids.map((id) => Number(id)).filter((id) => Number.isFinite(id));
        if (normalizedIds.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No valid booking IDs provided' },
                { status: 400 }
            );
        }

        const { rowCount } = await query('DELETE FROM bookings WHERE id = ANY($1::int[])', [
            normalizedIds,
        ]);

        return NextResponse.json({
            success: true,
            message: `Successfully deleted ${rowCount ?? 0} booking records`,
        });
    } catch (error) {
        log.error('Bulk delete error', {
            route: '/api/bookings/bulk-delete',
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to delete bookings' },
            { status: 500 }
        );
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
