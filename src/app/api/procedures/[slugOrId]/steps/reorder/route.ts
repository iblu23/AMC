import { NextRequest } from 'next/server';
import { reorderProcedureSteps } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return reorderProcedureSteps(request, slugOrId);
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
