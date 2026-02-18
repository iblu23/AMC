import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-helpers';
import { requireAdmin } from '@/lib/auth';

// GET /api/testimonials — Admin: all testimonials; Public: visible only
export async function GET(request: NextRequest) {
  try {
    const isAdmin = request.headers.get('authorization');
    
    if (isAdmin) {
      requireAdmin(request);
      const testimonials = await prisma.testimonial.findMany({
        orderBy: { review_date: 'desc' },
      });
      return successResponse(testimonials);
    }

    // Public: only visible
    const testimonials = await prisma.testimonial.findMany({
      where: { is_visible: 1 },
      orderBy: { review_date: 'desc' },
    });
    return successResponse(testimonials);
  } catch (error) {
    return handleApiError(error);
  }
}
