import { listServiceCategories } from '@/server/controllers/services';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler() {
    return listServiceCategories();
}

export const GET = withErrorHandling(GETHandler, { route: '/api/services/categories' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
