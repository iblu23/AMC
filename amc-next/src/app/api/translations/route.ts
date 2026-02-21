import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get('entity_type');
    const entityId = searchParams.get('entity_id');
    const lang = searchParams.get('lang');

    const where: Record<string, unknown> = {};
    if (entityType) where.entityType = entityType;
    if (entityId) where.entityId = parseInt(entityId);
    if (lang) where.lang = lang;

    const translations = await prisma.contentTranslation.findMany({ where });
    return NextResponse.json({ success: true, data: translations });
  } catch (error) {
    console.error('Error fetching translations:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch translations' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = await request.json();
    const { entity_type, entity_id, field_name, lang, value } = body;

    if (!entity_type || !entity_id || !field_name || !lang || value === undefined) {
      return NextResponse.json({ success: false, error: 'All fields are required' }, { status: 400 });
    }

    const translation = await prisma.contentTranslation.upsert({
      where: {
        entityType_entityId_fieldName_lang: {
          entityType: entity_type,
          entityId: parseInt(entity_id),
          fieldName: field_name,
          lang,
        },
      },
      update: { value, updatedAt: new Date() },
      create: { entityType: entity_type, entityId: parseInt(entity_id), fieldName: field_name, lang, value },
    });

    return NextResponse.json({ success: true, data: translation });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error saving translation:', error);
    return NextResponse.json({ success: false, error: 'Failed to save translation' }, { status: 500 });
  }
}
