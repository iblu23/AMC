import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const specialties = await prisma.specialty.findMany({
      where: { isActive: 1 },
      orderBy: { orderIndex: 'asc' },
    });
    return NextResponse.json({ success: true, data: specialties });
  } catch (error) {
    console.error('Error fetching specialties:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch specialties' }, { status: 500 });
  }
}
