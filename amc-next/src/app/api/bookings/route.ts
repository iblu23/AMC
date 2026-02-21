import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, getAuthFromRequest } from '@/lib/auth';
import { randomUUID } from 'crypto';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          service: { select: { name: true } },
          staff: { select: { name: true } },
        },
      }),
      prisma.booking.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: bookings,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    console.error('Error fetching bookings:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch bookings' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { service_id, staff_id, customer_name, customer_email, customer_phone, booking_date, booking_time, notes } = body;

    if (!customer_name || !customer_email || !customer_phone || !booking_date || !booking_time) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    const service = service_id ? await prisma.service.findUnique({ where: { id: parseInt(service_id) } }) : null;

    const booking = await prisma.booking.create({
      data: {
        bookingReference: `AMC-${Date.now()}-${randomUUID().slice(0, 4).toUpperCase()}`,
        serviceId: service_id ? parseInt(service_id) : null,
        staffId: staff_id ? parseInt(staff_id) : null,
        customerName: customer_name,
        customerEmail: customer_email,
        customerPhone: customer_phone,
        bookingDate: new Date(booking_date),
        bookingTime: new Date(`1970-01-01T${booking_time}`),
        durationMinutes: service?.durationMinutes || 60,
        notes: notes || null,
        amount: service?.price || 0,
      },
    });

    return NextResponse.json({ success: true, data: booking }, { status: 201 });
  } catch (error) {
    console.error('Error creating booking:', error);
    return NextResponse.json({ success: false, error: 'Failed to create booking' }, { status: 500 });
  }
}
