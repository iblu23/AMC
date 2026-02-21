import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    const backgrounds = await prisma.sectionBackground.findMany({ orderBy: { pageKey: 'asc' } });
    return NextResponse.json({ success: true, data: backgrounds });
  } catch (error) {
    console.error('Error fetching section backgrounds:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch backgrounds' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = await request.json();
    const { page_key, filename, original_name, url } = body;
    if (!page_key) return NextResponse.json({ success: false, error: 'page_key required' }, { status: 400 });
    const bg = await prisma.sectionBackground.upsert({
      where: { pageKey: page_key },
      update: { filename: filename || 'bg', originalName: original_name || filename || 'bg', url: url || '', updatedAt: new Date() },
      create: { pageKey: page_key, filename: filename || 'bg', originalName: original_name || filename || 'bg', url: url || '' },
    });
    return NextResponse.json({ success: true, data: bg });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    console.error('Error updating background:', error);
    return NextResponse.json({ success: false, error: 'Failed to update background' }, { status: 500 });
  }
}
