import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (_request: NextRequest, { params }: { params: { booking_id: string } }) => {
        const { rows } = await query(
            `SELECT * FROM payments
             WHERE booking_id = $1
             ORDER BY created_at DESC
             LIMIT 1`,
            [params.booking_id]
        );

        if (!rows[0]) {
            return NextResponse.json(
                { success: false, error: 'Payment not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true, data: rows[0] });
    },
    {
        route: '/api/payments/[booking_id]',
    }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
