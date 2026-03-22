import { NextRequest } from 'next/server';
import { listAvailableStaff } from '@/server/controllers/staff';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    return listAvailableStaff(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/staff/available' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
