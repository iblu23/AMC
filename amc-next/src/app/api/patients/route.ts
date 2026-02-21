import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search');

    const where: Record<string, unknown> = { isActive: 1 };
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      prisma.patient.count({ where }),
    ]);

    return NextResponse.json({ success: true, data: patients, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    console.error('Error fetching patients:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch patients' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = await request.json();
    const { first_name, last_name, email, phone, date_of_birth, notes } = body;
    if (!first_name || !last_name) return NextResponse.json({ success: false, error: 'First and last name required' }, { status: 400 });

    const patient = await prisma.patient.create({
      data: { firstName: first_name, lastName: last_name, email: email || null, phone: phone || null, dateOfBirth: date_of_birth ? new Date(date_of_birth) : null, notes: notes || null },
    });
    return NextResponse.json({ success: true, data: patient }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    console.error('Error creating patient:', error);
    return NextResponse.json({ success: false, error: 'Failed to create patient' }, { status: 500 });
  }
}
