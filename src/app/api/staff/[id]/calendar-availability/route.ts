import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../../auth';
import { updateCalendarAvailability } from '@/server/controllers/staff';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function PATCHHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    const { id } = await params;
    return updateCalendarAvailability(request, Number.parseInt(id, 10));
}

export const PATCH = withErrorHandling(PATCHHandler, { route: '/api/staff/[id]/calendar-availability' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
