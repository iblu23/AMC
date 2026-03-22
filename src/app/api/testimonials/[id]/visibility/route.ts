import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { testimonials } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { toTestimonialApiRow } from '../../_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function PATCHHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const tid = Number.parseInt(id, 10);

        const rows = await db
            .select({ isVisible: testimonials.isVisible })
            .from(testimonials)
            .where(eq(testimonials.id, tid))
            .limit(1);
        if (!rows[0]) {
            return error('Not found', 404);
        }

        const newVal = rows[0].isVisible ? 0 : 1;
        const updated = await db
            .update(testimonials)
            .set({ isVisible: newVal, updatedAt: new Date() })
            .where(eq(testimonials.id, tid))
            .returning();

        return success(toTestimonialApiRow(updated[0]));
    } catch (e) {
        log.error('Error toggling testimonial visibility', {
            route: '/api/testimonials/[id]/visibility',
            error: e,
        });
        return error('Failed to toggle visibility', 500);
    }
}

export const PATCH = withErrorHandling(PATCHHandler, { route: '/api/testimonials/[id]/visibility' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
