import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-helpers';
import { requireAdmin } from '@/lib/auth';

// GET /api/testimonials — Admin: all testimonials; Public: approved only
export async function GET(request: NextRequest) {
  try {
    const isAdmin = request.headers.get('authorization');
    
    if (isAdmin) {
      requireAdmin(request);
      const testimonials = await prisma.testimonial.findMany({
        orderBy: { date: 'desc' },
      });
      return successResponse(testimonials);
    }

    // Public: only approved
    const testimonials = await prisma.testimonial.findMany({
      where: { isApproved: true },
      orderBy: { date: 'desc' },
    });
    return successResponse(testimonials);
  } catch (error) {
    return handleApiError(error);
  }
}
