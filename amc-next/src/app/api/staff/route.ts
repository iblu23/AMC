import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { applyTranslationsToRows } from '@/lib/translations';
import { uploadToR2, parseFormDataFile } from '@/lib/r2';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('active_only') !== 'false';
    const lang = searchParams.get('lang');

    const staff = await prisma.staff.findMany({
      where: activeOnly ? { isActive: 1 } : undefined,
      orderBy: [{ orderIndex: 'asc' }, { name: 'asc' }],
    });

    const rows = staff.map((s) => ({ ...s }));
    const translated = await applyTranslationsToRows(rows as Record<string, unknown>[], 'staff', lang);

    return NextResponse.json({ success: true, data: translated });
  } catch (error) {
    console.error('Error fetching staff:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch staff' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);

    const formData = await request.formData();
    const name = formData.get('name') as string;
    const title = formData.get('title') as string;

    if (!name || !title) {
      return NextResponse.json({ success: false, error: 'Name and title are required' }, { status: 400 });
    }

    let imageUrl: string | null = null;
    const file = await parseFormDataFile(formData, 'image');
    if (file) {
      const uploaded = await uploadToR2(file.buffer, file.originalName, 'staff', file.mimeType);
      imageUrl = uploaded.url;
    }

    const staff = await prisma.staff.create({
      data: {
        name,
        title,
        specialization: (formData.get('specialization') as string) || null,
        bio: (formData.get('bio') as string) || null,
        email: (formData.get('email') as string) || null,
        phone: (formData.get('phone') as string) || null,
        orderIndex: parseInt((formData.get('order_index') as string) || '0') || 0,
        imageUrl,
      },
    });

    return NextResponse.json({ success: true, data: staff }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'Forbidden') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Error creating staff:', error);
    return NextResponse.json({ success: false, error: 'Failed to create staff' }, { status: 500 });
  }
}
