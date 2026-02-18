import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { applyTranslationsToRow } from '@/lib/translations';

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    try {
        const { slug } = await params;
        const lang = request.nextUrl.searchParams.get('lang');
        const id = parseInt(slug);

        const article = await prisma.news.findFirst({
            where: isNaN(id) ? { slug } : { OR: [{ slug }, { id }] },
            include: { author: { select: { name: true } } },
        });

        if (!article) return errorResponse('Article not found', 404);

        const result = { ...article, author_name: article.author?.name || null };
        const translated = await applyTranslationsToRow(
            result as unknown as Record<string, unknown>,
            'news',
            lang
        );

        return successResponse(translated);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    try {
        requireAdmin(request);
        const { slug } = await params;
        const id = parseInt(slug);
        const body = await request.json();

        const existing = await prisma.news.findFirst({
            where: isNaN(id) ? { slug } : { id },
        });
        if (!existing) return errorResponse('Article not found', 404);

        const published = body.is_published === true || body.is_published === 'true';
        let publishedAt = existing.publishedAt;
        if (published && !existing.isPublished) {
            publishedAt = new Date();
        }

        const updated = await prisma.news.update({
            where: { id: existing.id },
            data: {
                title: body.title ?? existing.title,
                excerpt: body.excerpt !== undefined ? body.excerpt : existing.excerpt,
                content: body.content ?? existing.content,
                authorId:
                    body.author_id !== undefined
                        ? body.author_id
                            ? parseInt(body.author_id)
                            : null
                        : existing.authorId,
                isPublished: published ? 1 : 0,
                publishedAt,
                updatedAt: new Date(),
            },
        });

        return successResponse(updated);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        requireAdmin(request);
        const { slug } = await params;
        const id = parseInt(slug);

        const existing = await prisma.news.findFirst({
            where: isNaN(id) ? { slug } : { id },
        });
        if (!existing) return errorResponse('Article not found', 404);

        await prisma.news.delete({ where: { id: existing.id } });
        return successResponse({ message: 'Article deleted successfully' });
    } catch (error) {
        return handleApiError(error);
    }
}
