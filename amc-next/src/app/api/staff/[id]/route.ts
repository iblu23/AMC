import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { applyTranslationsToRow } from '@/lib/translations';
import { uploadToR2, parseFormDataFile, deleteFromR2 } from '@/lib/r2';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const lang = new URL(request.url).searchParams.get('lang');

    const staff = await prisma.staff.findUnique({ where: { id: parseInt(id) } });
    if (!staff) {
      return NextResponse.json({ success: false, error: 'Staff member not found' }, { status: 404 });
    }

    const translated = await applyTranslationsToRow({ ...staff } as Record<string, unknown>, 'staff', lang);
    return NextResponse.json({ success: true, data: translated });
  } catch (error) {
    console.error('Error fetching staff member:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch staff member' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    const staffId = parseInt(id);

    const existing = await prisma.staff.findUnique({ where: { id: staffId } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Staff member not found' }, { status: 404 });
    }

    const formData = await request.formData();
    let imageUrl = existing.imageUrl;

    const file = await parseFormDataFile(formData, 'image');
    if (file) {
      if (existing.imageUrl) await deleteFromR2(existing.imageUrl).catch(() => {});
      const uploaded = await uploadToR2(file.buffer, file.originalName, 'staff', file.mimeType);
      imageUrl = uploaded.url;
    }

    const staff = await prisma.staff.update({
      where: { id: staffId },
      data: {
        name: (formData.get('name') as string) || existing.name,
        title: (formData.get('title') as string) || existing.title,
        specialization: formData.has('specialization') ? (formData.get('specialization') as string) || null : existing.specialization,
        bio: formData.has('bio') ? (formData.get('bio') as string) || null : existing.bio,
        email: formData.has('email') ? (formData.get('email') as string) || null : existing.email,
        phone: formData.has('phone') ? (formData.get('phone') as string) || null : existing.phone,
        orderIndex: formData.has('order_index') ? parseInt((formData.get('order_index') as string) || '0') : existing.orderIndex,
        isActive: formData.has('is_active') ? parseInt((formData.get('is_active') as string) || '1') : existing.isActive,
        consultationStatus: formData.has('consultation_status') ? (formData.get('consultation_status') as string) : existing.consultationStatus,
        imageUrl,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, data: staff });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error updating staff:', error);
    return NextResponse.json({ success: false, error: 'Failed to update staff' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    const staffId = parseInt(id);

    const existing = await prisma.staff.findUnique({ where: { id: staffId } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Staff member not found' }, { status: 404 });
    }

    if (existing.imageUrl) await deleteFromR2(existing.imageUrl).catch(() => {});
    await prisma.staff.delete({ where: { id: staffId } });

    return NextResponse.json({ success: true, message: 'Staff member deleted' });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error deleting staff:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete staff' }, { status: 500 });
  }
}
