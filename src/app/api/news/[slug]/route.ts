import { NextRequest } from 'next/server';
import { getNewsBySlug, updateNews, removeNews } from '@/server/controllers/news';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { requireNewsManage } from '../auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    return getNewsBySlug(request, slug);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/news/[slug]' });

async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return updateNews(request, slug);
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/news/[slug]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return removeNews(request, slug);
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/news/[slug]' });

export const POST = methodNotAllowed('POST');
