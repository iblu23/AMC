import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { applyTranslationsToRows } from '@/lib/translations';

export async function GET(request: NextRequest) {
  try {
    const lang = new URL(request.url).searchParams.get('lang');
    const services = await prisma.service.findMany({
      where: { isActive: 1 },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    const translated = await applyTranslationsToRows(services.map((s) => ({ ...s })) as Record<string, unknown>[], 'service', lang);
    return NextResponse.json({ success: true, data: translated });
  } catch (error) {
    console.error('Error fetching services:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch services' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = await request.json();
    const { name, description, duration_minutes, price, category } = body;
    if (!name || price === undefined) return NextResponse.json({ success: false, error: 'Name and price required' }, { status: 400 });
    const slug = name.toLowerCase().replace(/[^a-z0-9ąćęłńóśźż]+/g, '-').replace(/(^-|-$)/g, '');
    const service = await prisma.service.create({
      data: { name, slug, description: description || null, durationMinutes: duration_minutes || 60, price: parseFloat(price), category: category || null },
    });
    return NextResponse.json({ success: true, data: service }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error creating service:', error);
    return NextResponse.json({ success: false, error: 'Failed to create service' }, { status: 500 });
  }
}
