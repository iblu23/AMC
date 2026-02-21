import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const staffId = new URL(request.url).searchParams.get('staff_id');
    const where: Record<string, unknown> = {};
    if (staffId) where.staffId = parseInt(staffId);
    const certs = await prisma.staffCertification.findMany({ where, orderBy: { orderIndex: 'asc' }, include: { staff: { select: { name: true } } } });
    return NextResponse.json({ success: true, data: certs });
  } catch (error) {
    console.error('Error fetching certifications:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch certifications' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = await request.json();
    const { staff_id, name, institution, year, order_index } = body;
    if (!staff_id || !name) return NextResponse.json({ success: false, error: 'staff_id and name required' }, { status: 400 });
    const cert = await prisma.staffCertification.create({
      data: { staffId: parseInt(staff_id), name, institution: institution || null, year: year || null, orderIndex: order_index || 0 },
    });
    return NextResponse.json({ success: true, data: cert }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    console.error('Error creating certification:', error);
    return NextResponse.json({ success: false, error: 'Failed to create certification' }, { status: 500 });
  }
}
