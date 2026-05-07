/**
 * GET /api/admin/seo-quality-scoring/reviews
 * POST /api/admin/seo-quality-scoring/reviews/:id/action
 *
 * Editorial review queue management
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    getReviewQueue,
    assignReview,
    submitReview,
} from '@/server/services/seoScoringJobQueue';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-quality-scoring/reviews';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || undefined;
    const assignedToMe = searchParams.get('assignedToMe') === 'true';
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const { reviews, total } = await getReviewQueue(
        status,
        assignedToMe ? auth.user.id : undefined,
        limit,
        offset
    );

    return success({ reviews, total });
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const url = new URL(request.url);
    const reviewId = url.pathname.split('/').pop();

    if (!reviewId || reviewId === 'reviews') {
        return error('Review ID required', 400);
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return error('Invalid JSON body', 400);
    }

    const { action, notes, decision } = body as {
        action: 'assign' | 'submit';
        notes?: string;
        decision?: 'approve' | 'reject' | 'escalate' | 'request_changes';
    };

    try {
        if (action === 'assign') {
            await assignReview(reviewId, auth.user.id);
            return success({ message: 'Review assigned' });
        }

        if (action === 'submit') {
            if (!decision) {
                return error('Decision required', 400);
            }
            await submitReview(reviewId, decision, notes);
            return success({ message: 'Review submitted' });
        }

        return error('Invalid action', 400);
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Review action failed', {
            reviewId,
            action,
            error: errorMessage,
        });
        return error('Action failed', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
