import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { requireAdmin } from '@/lib/auth';

// PATCH /api/testimonials/[id] — Toggle approval
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireAdmin(request);
    const { id } = await params;
    const body = await request.json();

    const testimonial = await prisma.testimonial.findUnique({ where: { id } });
    if (!testimonial) {
      return errorResponse('Testimonial not found', 404);
    }

    const updated = await prisma.testimonial.update({
      where: { id },
      data: {
        isApproved: typeof body.isApproved === 'boolean' ? body.isApproved : !testimonial.isApproved,
      },
    });

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/testimonials/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireAdmin(request);
    const { id } = await params;

    const testimonial = await prisma.testimonial.findUnique({ where: { id } });
    if (!testimonial) {
      return errorResponse('Testimonial not found', 404);
    }

    await prisma.testimonial.delete({ where: { id } });

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
