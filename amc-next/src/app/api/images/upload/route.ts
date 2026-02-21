import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { uploadToR2, parseFormDataFile } from '@/lib/r2';

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const formData = await request.formData();
    const file = await parseFormDataFile(formData, 'image');

    if (!file) {
      return NextResponse.json({ success: false, error: 'No image file provided' }, { status: 400 });
    }

    const folder = (formData.get('folder') as string) || 'uploads';
    const altText = (formData.get('alt_text') as string) || null;
    const category = (formData.get('category') as string) || null;

    const uploaded = await uploadToR2(file.buffer, file.originalName, folder, file.mimeType);

    const image = await prisma.image.create({
      data: {
        filename: uploaded.filename,
        originalName: file.originalName,
        url: uploaded.url,
        altText,
        category,
        size: file.size,
        mimeType: file.mimeType,
      },
    });

    return NextResponse.json({ success: true, data: image }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error uploading image:', error);
    return NextResponse.json({ success: false, error: 'Failed to upload image' }, { status: 500 });
  }
}
