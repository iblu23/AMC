import { NextRequest } from 'next/server';
import { reorderProcedures } from '@/server/controllers/procedures';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PATCHHandler(request: NextRequest) {
    return reorderProcedures(request);
}

export const PATCH = withErrorHandling(PATCHHandler, { route: '/api/procedures/reorder' });
