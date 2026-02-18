import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import {
    successResponse,
    errorResponse,
    paginatedResponse,
    handleApiError,
    generateSlug,
} from '@/lib/api-helpers';
import { applyTranslationsToRows } from '@/lib/translations';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '10');
        const publishedOnly = searchParams.get('published_only') !== 'false';
        const lang = searchParams.get('lang');
        const offset = (page - 1) * limit;

        const where = publishedOnly ? { isPublished: 1 } : undefined;

        const [total, news] = await Promise.all([
            prisma.news.count({ where }),
            prisma.news.findMany({
                where,
                include: { author: { select: { name: true } } },
                orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
                skip: offset,
                take: limit,
            }),
        ]);

        const newsWithAuthor = news.map((n) => ({
            ...n,
            author_name: n.author?.name || null,
        }));

        const translated = await applyTranslationsToRows(
            newsWithAuthor as unknown as Record<string, unknown>[],
            'news',
            lang
        );

        return paginatedResponse(translated, { page, limit, total });
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        requireAdmin(request);
        const body = await request.json();
        const { title, excerpt, content, author_id, is_published } = body;

        if (!title || !content) {
            return errorResponse('Title and content are required', 400);
        }

        let slug = generateSlug(title);
        const existing = await prisma.news.findUnique({ where: { slug } });
        if (existing) slug = `${slug}-${Date.now()}`;

        const published = is_published === true || is_published === 'true';

        const article = await prisma.news.create({
            data: {
                title,
                slug,
                excerpt: excerpt || null,
                content,
                authorId: author_id ? parseInt(author_id) : null,
                isPublished: published ? 1 : 0,
                publishedAt: published ? new Date() : null,
            },
        });

        return successResponse(article, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
