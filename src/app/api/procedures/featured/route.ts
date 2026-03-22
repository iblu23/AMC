import { NextRequest } from 'next/server';
import { listFeaturedProcedures } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    return listFeaturedProcedures(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/featured' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
