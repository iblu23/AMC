import { NextRequest } from 'next/server';
import { removeProcedureCategory } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { requireProceduresManage } from '../../auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ category: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { category } = await params;
    return removeProcedureCategory(request, category);
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/procedures/categories/[category]' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
