import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { applyTranslationsToRow } from '@/lib/translations';
import { uploadToR2, parseFormDataFile, deleteFromR2 } from '@/lib/r2';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const lang = new URL(request.url).searchParams.get('lang');
    const isSlug = isNaN(parseInt(id));

    const procedure = isSlug
      ? await prisma.procedure.findUnique({ where: { slug: id }, include: { steps: { orderBy: { orderIndex: 'asc' }, include: { image: true } }, service: true } })
      : await prisma.procedure.findUnique({ where: { id: parseInt(id) }, include: { steps: { orderBy: { orderIndex: 'asc' }, include: { image: true } }, service: true } });

    if (!procedure) return NextResponse.json({ success: false, error: 'Procedure not found' }, { status: 404 });

    const translated = await applyTranslationsToRow({ ...procedure } as Record<string, unknown>, 'procedure', lang);
    return NextResponse.json({ success: true, data: translated });
  } catch (error) {
    console.error('Error fetching procedure:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch procedure' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    const procId = parseInt(id);

    const existing = await prisma.procedure.findUnique({ where: { id: procId } });
    if (!existing) return NextResponse.json({ success: false, error: 'Procedure not found' }, { status: 404 });

    const formData = await request.formData();
    let imageUrl = existing.imageUrl;

    const file = await parseFormDataFile(formData, 'image');
    if (file) {
      if (existing.imageUrl) await deleteFromR2(existing.imageUrl).catch(() => {});
      const uploaded = await uploadToR2(file.buffer, file.originalName, 'procedures', file.mimeType);
      imageUrl = uploaded.url;
    }

    const oldPrice = existing.price;
    const newPrice = formData.has('price') ? parseFloat((formData.get('price') as string) || '0') : existing.price;

    const procedure = await prisma.procedure.update({
      where: { id: procId },
      data: {
        name: (formData.get('name') as string) || existing.name,
        category: formData.has('category') ? (formData.get('category') as string) || null : existing.category,
        subcategory: formData.has('subcategory') ? (formData.get('subcategory') as string) || null : existing.subcategory,
        description: formData.has('description') ? (formData.get('description') as string) || null : existing.description,
        requirements: formData.has('requirements') ? (formData.get('requirements') as string) || null : existing.requirements,
        price: newPrice,
        priceText: formData.has('price_text') ? (formData.get('price_text') as string) || null : existing.priceText,
        durationMinutes: formData.has('duration_minutes') ? parseInt((formData.get('duration_minutes') as string) || '60') : existing.durationMinutes,
        imageUrl,
        isActive: formData.has('is_active') ? parseInt((formData.get('is_active') as string) || '1') : existing.isActive,
        isFeatured: formData.has('is_featured') ? parseInt((formData.get('is_featured') as string) || '0') : existing.isFeatured,
        updatedAt: new Date(),
      },
    });

    if (oldPrice !== newPrice) {
      await prisma.priceHistory.create({ data: { procedureId: procId, oldPrice, newPrice } });
    }

    return NextResponse.json({ success: true, data: procedure });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error updating procedure:', error);
    return NextResponse.json({ success: false, error: 'Failed to update procedure' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    const procId = parseInt(id);

    const existing = await prisma.procedure.findUnique({ where: { id: procId } });
    if (!existing) return NextResponse.json({ success: false, error: 'Procedure not found' }, { status: 404 });

    if (existing.imageUrl) await deleteFromR2(existing.imageUrl).catch(() => {});
    await prisma.procedure.delete({ where: { id: procId } });

    return NextResponse.json({ success: true, message: 'Procedure deleted' });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error deleting procedure:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete procedure' }, { status: 500 });
  }
}
