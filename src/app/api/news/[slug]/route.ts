import { NextRequest } from 'next/server';
import { getNewsBySlug, updateNews, removeNews } from '@/server/controllers/news';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    return getNewsBySlug(request, slug);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    return updateNews(request, slug);
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const { slug } = await params;
    return removeNews(slug);
}

export const POST = methodNotAllowed('POST');
