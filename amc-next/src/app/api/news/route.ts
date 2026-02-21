import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { applyTranslationsToRows } from '@/lib/translations';
import { uploadToR2, parseFormDataFile } from '@/lib/r2';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lang = searchParams.get('lang');
    const publishedOnly = searchParams.get('published_only') !== 'false';

    const news = await prisma.news.findMany({
      where: publishedOnly ? { isPublished: 1 } : undefined,
      orderBy: { publishedAt: 'desc' },
      include: { author: { select: { name: true } } },
    });

    const rows = news.map((n) => ({ ...n, author_name: n.author?.name || null }));
    const translated = await applyTranslationsToRows(rows as Record<string, unknown>[], 'news', lang);

    return NextResponse.json({ success: true, data: translated });
  } catch (error) {
    console.error('Error fetching news:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch news' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const formData = await request.formData();
    const title = formData.get('title') as string;
    const content = formData.get('content') as string;

    if (!title || !content) {
      return NextResponse.json({ success: false, error: 'Title and content are required' }, { status: 400 });
    }

    const slug = (formData.get('slug') as string) || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    let imageUrl: string | null = null;
    const file = await parseFormDataFile(formData, 'image');
    if (file) {
      const uploaded = await uploadToR2(file.buffer, file.originalName, 'news', file.mimeType);
      imageUrl = uploaded.url;
    }

    const isPublished = parseInt((formData.get('is_published') as string) || '0');

    const article = await prisma.news.create({
      data: {
        title,
        slug,
        excerpt: (formData.get('excerpt') as string) || null,
        content,
        imageUrl,
        authorId: formData.get('author_id') ? parseInt(formData.get('author_id') as string) : null,
        isPublished,
        publishedAt: isPublished === 1 ? new Date() : null,
      },
    });

    return NextResponse.json({ success: true, data: article }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error creating news:', error);
    return NextResponse.json({ success: false, error: 'Failed to create news' }, { status: 500 });
  }
}
