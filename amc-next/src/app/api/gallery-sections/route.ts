import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const sections = await prisma.gallerySection.findMany({
      where: { isActive: 1 },
      orderBy: { orderIndex: 'asc' },
      include: { photos: { orderBy: { orderIndex: 'asc' } } },
    });
    return NextResponse.json({ success: true, data: sections });
  } catch (error) {
    console.error('Error fetching gallery sections:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch gallery sections' }, { status: 500 });
  }
}
