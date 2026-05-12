import { NextRequest, NextResponse } from 'next/server';
import { listAvailableStaff } from '@/server/controllers/staff';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const response = await listAvailableStaff(request);
    const next = NextResponse.json(await response.json(), {
        status: response.status,
        headers: response.headers,
    });
    next.headers.set(
        'Cache-Control',
        'public, max-age=60, stale-while-revalidate=300'
    );
    return next;
}

export const GET = withErrorHandling(GETHandler, { route: '/api/staff/available' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
