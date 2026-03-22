import { NextRequest } from 'next/server';
import { listNews, createNews } from '@/server/controllers/news';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { requireNewsManage } from './auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    return listNews(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/news' });

async function POSTHandler(request: NextRequest) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;
    return createNews(request);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/news' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
