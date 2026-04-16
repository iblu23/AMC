import { NextRequest } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import {
    getMediaQuotaPolicyController,
    updateMediaQuotaPolicyController,
} from '@/server/controllers/procedureMedia';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    return getMediaQuotaPolicyController(request);
}

export const GET = withErrorHandling(GETHandler, {
    route: '/api/admin/media/quotas',
});

async function PUTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    return updateMediaQuotaPolicyController(request);
}

export const PUT = withErrorHandling(PUTHandler, {
    route: '/api/admin/media/quotas',
});

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
