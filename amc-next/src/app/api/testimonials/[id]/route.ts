import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { requireAdmin } from '@/lib/auth';

// PATCH /api/testimonials/[id] — Toggle visibility
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireAdmin(request);
    const { id } = await params;
    const numId = parseInt(id, 10);
    const body = await request.json();

    const testimonial = await prisma.testimonial.findUnique({ where: { id: numId } });
    if (!testimonial) {
      return errorResponse('Testimonial not found', 404);
    }

    const updated = await prisma.testimonial.update({
      where: { id: numId },
      data: {
        is_visible: body.is_visible !== undefined ? (body.is_visible ? 1 : 0) : (testimonial.is_visible === 1 ? 0 : 1),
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
    const numId = parseInt(id, 10);

    const testimonial = await prisma.testimonial.findUnique({ where: { id: numId } });
    if (!testimonial) {
      return errorResponse('Testimonial not found', 404);
    }

    await prisma.testimonial.delete({ where: { id: numId } });

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
