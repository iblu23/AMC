import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { applyTranslationsToRow } from '@/lib/translations';
import { uploadToR2, parseFormDataFile, deleteFromR2 } from '@/lib/r2';

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const lang = new URL(request.url).searchParams.get('lang');

    const article = await prisma.news.findUnique({
      where: { slug },
      include: { author: { select: { name: true } } },
    });

    if (!article) {
      return NextResponse.json({ success: false, error: 'Article not found' }, { status: 404 });
    }

    const row = { ...article, author_name: article.author?.name || null };
    const translated = await applyTranslationsToRow(row as Record<string, unknown>, 'news', lang);

    return NextResponse.json({ success: true, data: translated });
  } catch (error) {
    console.error('Error fetching article:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch article' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    await requireAdmin(request);
    const { slug } = await params;

    const existing = await prisma.news.findUnique({ where: { slug } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Article not found' }, { status: 404 });
    }

    const formData = await request.formData();
    let imageUrl = existing.imageUrl;

    const file = await parseFormDataFile(formData, 'image');
    if (file) {
      if (existing.imageUrl) await deleteFromR2(existing.imageUrl).catch(() => {});
      const uploaded = await uploadToR2(file.buffer, file.originalName, 'news', file.mimeType);
      imageUrl = uploaded.url;
    }

    const isPublished = formData.has('is_published') ? parseInt((formData.get('is_published') as string) || '0') : existing.isPublished;

    const article = await prisma.news.update({
      where: { slug },
      data: {
        title: (formData.get('title') as string) || existing.title,
        excerpt: formData.has('excerpt') ? (formData.get('excerpt') as string) || null : existing.excerpt,
        content: (formData.get('content') as string) || existing.content,
        imageUrl,
        isPublished,
        publishedAt: isPublished === 1 && !existing.publishedAt ? new Date() : existing.publishedAt,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, data: article });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error updating article:', error);
    return NextResponse.json({ success: false, error: 'Failed to update article' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    await requireAdmin(request);
    const { slug } = await params;

    const existing = await prisma.news.findUnique({ where: { slug } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Article not found' }, { status: 404 });
    }

    if (existing.imageUrl) await deleteFromR2(existing.imageUrl).catch(() => {});
    await prisma.news.delete({ where: { slug } });

    return NextResponse.json({ success: true, message: 'Article deleted' });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error deleting article:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete article' }, { status: 500 });
  }
}
