import { NextRequest } from 'next/server';
import { toggleProcedureFeatured } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PATCHHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return toggleProcedureFeatured(request, slugOrId);
}

export const PATCH = withErrorHandling(PATCHHandler, {
    route: '/api/procedures/[slugOrId]/toggle-featured',
});

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
