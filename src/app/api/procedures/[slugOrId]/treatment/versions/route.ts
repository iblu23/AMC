import { NextRequest } from 'next/server';
import {
    createProcedureTreatmentComment,
    listProcedureTreatmentComments,
    listProcedureTreatmentVersions,
} from '@/server/controllers/procedures';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { requireProceduresManage } from '@/app/api/procedures/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    const include = request.nextUrl.searchParams.get('include');
    if (include === 'comments') {
        return listProcedureTreatmentComments(request, slugOrId);
    }
    return listProcedureTreatmentVersions(request, slugOrId);
}

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId } = await params;
    return createProcedureTreatmentComment(request, slugOrId);
}

export const GET = withErrorHandling(GETHandler, {
    route: '/api/procedures/[slugOrId]/treatment/versions',
});

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/procedures/[slugOrId]/treatment/versions',
});
