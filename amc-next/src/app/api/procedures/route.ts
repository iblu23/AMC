import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { applyTranslationsToRows } from '@/lib/translations';
import { uploadToR2, parseFormDataFile } from '@/lib/r2';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lang = searchParams.get('lang');
    const category = searchParams.get('category');
    const featured = searchParams.get('featured');

    const where: Record<string, unknown> = { isActive: 1 };
    if (category) where.category = category;
    if (featured === 'true') where.isFeatured = 1;

    const procedures = await prisma.procedure.findMany({
      where,
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
      include: { service: { select: { name: true, slug: true } }, steps: { orderBy: { orderIndex: 'asc' } } },
    });

    const rows = procedures.map((p) => ({ ...p }));
    const translated = await applyTranslationsToRows(rows as Record<string, unknown>[], 'procedure', lang);

    return NextResponse.json({ success: true, data: translated });
  } catch (error) {
    console.error('Error fetching procedures:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch procedures' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const formData = await request.formData();
    const name = formData.get('name') as string;

    if (!name) {
      return NextResponse.json({ success: false, error: 'Name is required' }, { status: 400 });
    }

    const slug = (formData.get('slug') as string) || name.toLowerCase().replace(/[^a-z0-9ąćęłńóśźż]+/g, '-').replace(/(^-|-$)/g, '');

    let imageUrl: string | null = null;
    const file = await parseFormDataFile(formData, 'image');
    if (file) {
      const uploaded = await uploadToR2(file.buffer, file.originalName, 'procedures', file.mimeType);
      imageUrl = uploaded.url;
    }

    const procedure = await prisma.procedure.create({
      data: {
        name,
        slug,
        category: (formData.get('category') as string) || null,
        subcategory: (formData.get('subcategory') as string) || null,
        description: (formData.get('description') as string) || null,
        requirements: (formData.get('requirements') as string) || null,
        price: parseFloat((formData.get('price') as string) || '0'),
        priceText: (formData.get('price_text') as string) || null,
        durationMinutes: parseInt((formData.get('duration_minutes') as string) || '60'),
        imageUrl,
        serviceId: formData.get('service_id') ? parseInt(formData.get('service_id') as string) : null,
        isFeatured: parseInt((formData.get('is_featured') as string) || '0'),
      },
    });

    return NextResponse.json({ success: true, data: procedure }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error creating procedure:', error);
    return NextResponse.json({ success: false, error: 'Failed to create procedure' }, { status: 500 });
  }
}
