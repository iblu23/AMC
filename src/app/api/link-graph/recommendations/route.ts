import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { log } from '@/lib/logger';
import * as linkGraphService from '@/server/services/linkGraphService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// ============================================================================
// GET - Fetch link recommendations
// ============================================================================

const querySchema = z.object({
    status: z.enum(['pending', 'approved', 'rejected', 'implemented', 'expired']).default('pending'),
    source_node_id: z.coerce.number().positive().optional(),
    target_node_id: z.coerce.number().positive().optional(),
    min_relevance: z.coerce.number().min(0).max(100).default(0),
    limit: z.coerce.number().min(1).max(100).default(20),
});

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const url = request.nextUrl;
        const params = querySchema.parse(Object.fromEntries(url.searchParams));

        const recommendations = await linkGraphService.getPendingRecommendations(
            params.limit,
            params.min_relevance
        );

        return NextResponse.json({
            success: true,
            data: {
                recommendations,
                count: recommendations.length,
            },
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return validationErrorResponse({
                route: '/api/link-graph/recommendations',
                message: 'Invalid query parameters',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }
        log.error('Recommendations query error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to fetch recommendations' }, { status: 500 });
    }
}

// ============================================================================
// POST - Create recommendation or update status
// ============================================================================

const createRecommendationSchema = z.object({
    action: z.literal('create'),
    source_node_id: z.number().positive(),
    target_node_id: z.number().positive(),
    recommendation_type: z.enum([
        'semantic_similarity',
        'authority_boost',
        'cluster_completion',
        'orphan_rescue',
        'user_journey',
        'content_gap',
    ]),
    suggested_anchor_texts: z.array(z.string()).min(1),
    relevance_score: z.number().min(0).max(100),
    expected_traffic_value: z.number().optional(),
    authority_impact: z.number().optional(),
});

const updateStatusSchema = z.object({
    action: z.enum(['approve', 'reject', 'implement']),
    recommendation_id: z.number().positive(),
    notes: z.string().optional(),
});

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const adminId = auth.user?.id ?? 0;

    try {
        const body = await request.json();
        const action = body.action;

        // Create recommendation
        if (action === 'create') {
            const parsed = createRecommendationSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph/recommendations',
                    message: 'Invalid create request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const id = await linkGraphService.createLinkRecommendation({
                sourceNodeId: parsed.data.source_node_id,
                targetNodeId: parsed.data.target_node_id,
                recommendationType: parsed.data.recommendation_type,
                suggestedAnchorTexts: parsed.data.suggested_anchor_texts,
                relevanceScore: parsed.data.relevance_score,
                expectedTrafficValue: parsed.data.expected_traffic_value,
                authorityImpact: parsed.data.authority_impact,
            });

            if (id === 0) {
                return NextResponse.json(
                    { success: false, error: 'Recommendation already exists' },
                    { status: 409 }
                );
            }

            log.info('Link recommendation created', {
                recommendationId: id,
                sourceNodeId: parsed.data.source_node_id,
                targetNodeId: parsed.data.target_node_id,
                adminId,
            });

            return NextResponse.json({ success: true, data: { id } }, { status: 201 });
        }

        // Approve recommendation
        if (action === 'approve') {
            const parsed = updateStatusSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph/recommendations',
                    message: 'Invalid approve request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const success = await linkGraphService.updateRecommendationStatus(
                parsed.data.recommendation_id,
                'approved',
                adminId,
                parsed.data.notes
            );

            if (!success) {
                return NextResponse.json(
                    { success: false, error: 'Recommendation not found' },
                    { status: 404 }
                );
            }

            log.info('Link recommendation approved', {
                recommendationId: parsed.data.recommendation_id,
                adminId,
            });

            return NextResponse.json({ success: true, data: { approved: true } });
        }

        // Reject recommendation
        if (action === 'reject') {
            const parsed = updateStatusSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph/recommendations',
                    message: 'Invalid reject request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const success = await linkGraphService.updateRecommendationStatus(
                parsed.data.recommendation_id,
                'rejected',
                adminId,
                parsed.data.notes
            );

            if (!success) {
                return NextResponse.json(
                    { success: false, error: 'Recommendation not found' },
                    { status: 404 }
                );
            }

            log.info('Link recommendation rejected', {
                recommendationId: parsed.data.recommendation_id,
                adminId,
            });

            return NextResponse.json({ success: true, data: { rejected: true } });
        }

        // Mark as implemented (creates the actual link)
        if (action === 'implement') {
            const parsed = updateStatusSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph/recommendations',
                    message: 'Invalid implement request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const success = await linkGraphService.updateRecommendationStatus(
                parsed.data.recommendation_id,
                'implemented',
                adminId,
                parsed.data.notes
            );

            if (!success) {
                return NextResponse.json(
                    { success: false, error: 'Recommendation not found' },
                    { status: 404 }
                );
            }

            log.info('Link recommendation implemented', {
                recommendationId: parsed.data.recommendation_id,
                adminId,
            });

            return NextResponse.json({ success: true, data: { implemented: true } });
        }

        return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
    } catch (error) {
        log.error('Recommendations POST error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to process request' }, { status: 500 });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/link-graph/recommendations' });
export const POST = withErrorHandling(POSTHandler, { route: '/api/link-graph/recommendations' });
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
