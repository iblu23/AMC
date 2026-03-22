import { NextRequest } from 'next/server';
import { getProcedurePriceHistory } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(
    _request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return getProcedurePriceHistory(slugOrId);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/[slugOrId]/price-history' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
