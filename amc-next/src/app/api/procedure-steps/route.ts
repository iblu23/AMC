import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const procedureId = new URL(request.url).searchParams.get('procedure_id');
    if (!procedureId) return NextResponse.json({ success: false, error: 'procedure_id required' }, { status: 400 });

    const steps = await prisma.procedureStep.findMany({
      where: { procedureId: parseInt(procedureId) },
      orderBy: { orderIndex: 'asc' },
      include: { image: true },
    });
    return NextResponse.json({ success: true, data: steps });
  } catch (error) {
    console.error('Error fetching procedure steps:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch steps' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = await request.json();
    const { procedure_id, title, instructions, order_index } = body;
    if (!procedure_id) return NextResponse.json({ success: false, error: 'procedure_id required' }, { status: 400 });

    const step = await prisma.procedureStep.create({
      data: { procedureId: parseInt(procedure_id), title: title || null, instructions: instructions || null, orderIndex: order_index || 0 },
    });
    return NextResponse.json({ success: true, data: step }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    console.error('Error creating step:', error);
    return NextResponse.json({ success: false, error: 'Failed to create step' }, { status: 500 });
  }
}
