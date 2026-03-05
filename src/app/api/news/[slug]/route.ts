import { NextRequest } from 'next/server';
import { getNewsBySlug, updateNews, removeNews } from '@/server/controllers/news';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { requireNewsManage } from '../auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    return getNewsBySlug(request, slug);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return updateNews(request, slug);
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return removeNews(request, slug);
}

export const POST = methodNotAllowed('POST');
