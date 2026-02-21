import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);

    const [staffCount, proceduresCount, newsCount, bookingsCount, patientsCount, testimonialsCount] =
      await Promise.all([
        prisma.staff.count({ where: { isActive: 1 } }),
        prisma.procedure.count({ where: { isActive: 1 } }),
        prisma.news.count({ where: { isPublished: 1 } }),
        prisma.booking.count(),
        prisma.patient.count({ where: { isActive: 1 } }),
        prisma.testimonial.count({ where: { isVisible: 1 } }),
      ]);

    const recentBookings = await prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { service: { select: { name: true } }, staff: { select: { name: true } } },
    });

    return NextResponse.json({
      success: true,
      data: {
        counts: { staff: staffCount, procedures: proceduresCount, news: newsCount, bookings: bookingsCount, patients: patientsCount, testimonials: testimonialsCount },
        recentBookings,
      },
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (error instanceof Error && error.message === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch stats' }, { status: 500 });
  }
}
