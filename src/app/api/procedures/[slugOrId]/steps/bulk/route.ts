import { NextRequest } from 'next/server';
import { saveProcedureStepsBulk } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { requireProceduresManage } from '../../../auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PUTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId } = await params;
    return saveProcedureStepsBulk(request, slugOrId);
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/procedures/[slugOrId]/steps/bulk' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
