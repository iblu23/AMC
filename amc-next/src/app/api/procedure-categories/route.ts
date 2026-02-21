import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    const categories = await prisma.procedureCategory.findMany({
      orderBy: { orderIndex: 'asc' },
    });
    return NextResponse.json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching procedure categories:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch categories' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = await request.json();
    const { name, description, order_index } = body;
    if (!name) return NextResponse.json({ success: false, error: 'Name required' }, { status: 400 });
    const slug = name.toLowerCase().replace(/[^a-z0-9ąćęłńóśźż]+/g, '-').replace(/(^-|-$)/g, '');
    const category = await prisma.procedureCategory.create({
      data: { name, slug, description: description || null, orderIndex: order_index || 0 },
    });
    return NextResponse.json({ success: true, data: category }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    console.error('Error creating category:', error);
    return NextResponse.json({ success: false, error: 'Failed to create category' }, { status: 500 });
  }
}
