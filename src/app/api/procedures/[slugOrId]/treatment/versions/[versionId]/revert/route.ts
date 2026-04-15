import { NextRequest } from 'next/server';
import { revertProcedureTreatmentVersion } from '@/server/controllers/procedures';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { requireProceduresManage } from '@/app/api/procedures/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string; versionId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId, versionId } = await params;
    return revertProcedureTreatmentVersion(request, slugOrId, versionId);
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/procedures/[slugOrId]/treatment/versions/[versionId]/revert',
});
