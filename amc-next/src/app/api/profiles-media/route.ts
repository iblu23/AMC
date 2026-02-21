import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { uploadToR2, parseFormDataFile } from '@/lib/r2';

export async function GET(request: NextRequest) {
  try {
    const staffId = new URL(request.url).searchParams.get('staff_id');
    const where: Record<string, unknown> = {};
    if (staffId) where.staffId = parseInt(staffId);
    const media = await prisma.profilesMedia.findMany({ where, orderBy: { orderIndex: 'asc' } });
    return NextResponse.json({ success: true, data: media });
  } catch (error) {
    console.error('Error fetching profile media:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch media' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const formData = await request.formData();
    const staffId = formData.get('staff_id') as string;
    if (!staffId) return NextResponse.json({ success: false, error: 'staff_id required' }, { status: 400 });

    const file = await parseFormDataFile(formData, 'file');
    if (!file) return NextResponse.json({ success: false, error: 'File required' }, { status: 400 });

    const uploaded = await uploadToR2(file.buffer, file.originalName, 'profiles', file.mimeType);
    const media = await prisma.profilesMedia.create({
      data: {
        entityType: 'staff',
        entityId: parseInt(staffId),
        mediaType: file.mimeType.startsWith('video/') ? 'video' : 'image',
        url: uploaded.url,
        altText: (formData.get('caption') as string) || null,
        orderIndex: parseInt((formData.get('order_index') as string) || '0'),
      },
    });
    return NextResponse.json({ success: true, data: media }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    console.error('Error creating profile media:', error);
    return NextResponse.json({ success: false, error: 'Failed to create media' }, { status: 500 });
  }
}
