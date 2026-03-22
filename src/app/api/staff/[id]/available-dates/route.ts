import { NextRequest } from 'next/server';
import { listAvailableDates } from '@/server/controllers/staff';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return listAvailableDates(request, Number.parseInt(id, 10));
}

export const GET = withErrorHandling(GETHandler, { route: '/api/staff/[id]/available-dates' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
