import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { log } from '@/lib/logger';
import * as linkGraphService from '@/server/services/linkGraphService';
import type { GraphQueryOptions } from '@/lib/internalLinkGraph';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// ============================================================================
// GET - Query nodes with filters
// ============================================================================

const querySchema = z.object({
    entity_type: z.enum(['procedure', 'staff', 'news', 'location', 'service', 'page', 'landing']).optional(),
    locale: z.string().length(2).optional(),
    is_orphan: z.enum(['true', 'false']).optional(),
    is_hub: z.enum(['true', 'false']).optional(),
    is_cornerstone: z.enum(['true', 'false']).optional(),
    min_authority: z.coerce.number().min(0).max(100).optional(),
    max_depth: z.coerce.number().min(0).optional(),
    limit: z.coerce.number().min(1).max(100).default(20),
    offset: z.coerce.number().min(0).default(0),
});

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const url = request.nextUrl;
        const params = querySchema.parse(Object.fromEntries(url.searchParams));

        const options: GraphQueryOptions = {
            entityType: params.entity_type,
            locale: params.locale,
            isOrphan: params.is_orphan === 'true',
            isHub: params.is_hub === 'true',
            isCornerstone: params.is_cornerstone === 'true',
            minAuthorityScore: params.min_authority,
            maxClickDepth: params.max_depth,
            limit: params.limit,
            offset: params.offset,
        };

        const nodes = await linkGraphService.queryNodes(options);
        const metrics = await linkGraphService.getGraphMetrics();

        return NextResponse.json({
            success: true,
            data: {
                nodes,
                metrics: {
                    totalNodes: metrics.totalNodes,
                    returned: nodes.length,
                    hasMore: nodes.length === params.limit,
                },
            },
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return validationErrorResponse({
                route: '/api/link-graph',
                message: 'Invalid query parameters',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }
        log.error('Link graph query error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to query link graph' }, { status: 500 });
    }
}

// ============================================================================
// POST - Create node or edge
// ============================================================================

const createNodeSchema = z.object({
    action: z.literal('create_node'),
    entity_type: z.enum(['procedure', 'staff', 'news', 'location', 'service', 'page', 'landing']),
    entity_id: z.number().positive(),
    locale: z.string().length(2).default('pl'),
    url_path: z.string().min(1),
    title: z.string().optional(),
    meta_description: z.string().optional(),
    topic_keywords: z.array(z.string()).optional(),
    is_cornerstone: z.boolean().optional(),
});

const createEdgeSchema = z.object({
    action: z.literal('create_edge'),
    source_node_id: z.number().positive(),
    target_node_id: z.number().positive(),
    link_type: z.enum(['contextual', 'navigational', 'related', 'breadcrumb', 'authoritative', 'cluster', 'semantic']),
    anchor_text: z.string().optional(),
    relevance_score: z.number().min(0).max(100).optional(),
    is_auto_generated: z.boolean().optional(),
});

const queueComputationSchema = z.object({
    action: z.literal('queue_computation'),
    computation_type: z.enum(['pagerank', 'clustering', 'orphan_detection', 'semantic_indexing', 'authority_snapshot', 'recommendation_gen']),
    priority: z.number().min(1).max(10).optional(),
    params: z.record(z.string(), z.unknown()).optional(),
});

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const adminId = auth.user?.id ?? 0;

    try {
        const body = await request.json();
        const action = body.action;

        // Create node
        if (action === 'create_node') {
            const parsed = createNodeSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph',
                    message: 'Invalid create_node request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const id = await linkGraphService.createNode({
                entityType: parsed.data.entity_type,
                entityId: parsed.data.entity_id,
                locale: parsed.data.locale,
                urlPath: parsed.data.url_path,
                title: parsed.data.title,
                metaDescription: parsed.data.meta_description,
                topicKeywords: parsed.data.topic_keywords,
                isCornerstone: parsed.data.is_cornerstone,
            });

            log.info('Link graph node created', {
                nodeId: id,
                entityType: parsed.data.entity_type,
                entityId: parsed.data.entity_id,
                adminId,
            });

            return NextResponse.json({ success: true, data: { id } }, { status: 201 });
        }

        // Create edge
        if (action === 'create_edge') {
            const parsed = createEdgeSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph',
                    message: 'Invalid create_edge request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const id = await linkGraphService.createEdge({
                sourceNodeId: parsed.data.source_node_id,
                targetNodeId: parsed.data.target_node_id,
                linkType: parsed.data.link_type,
                anchorText: parsed.data.anchor_text,
                relevanceScore: parsed.data.relevance_score,
                isAutoGenerated: parsed.data.is_auto_generated,
            });

            if (id === 0) {
                return NextResponse.json({ success: false, error: 'Edge already exists or invalid nodes' }, { status: 409 });
            }

            log.info('Link graph edge created', {
                edgeId: id,
                sourceNodeId: parsed.data.source_node_id,
                targetNodeId: parsed.data.target_node_id,
                adminId,
            });

            return NextResponse.json({ success: true, data: { id } }, { status: 201 });
        }

        // Queue computation
        if (action === 'queue_computation') {
            const parsed = queueComputationSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph',
                    message: 'Invalid queue_computation request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const id = await linkGraphService.queueComputation(
                parsed.data.computation_type,
                parsed.data.priority,
                parsed.data.params
            );

            log.info('Link graph computation queued', {
                jobId: id,
                computationType: parsed.data.computation_type,
                adminId,
            });

            return NextResponse.json({ success: true, data: { id, status: 'queued' } }, { status: 201 });
        }

        return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
    } catch (error) {
        log.error('Link graph POST error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to process request' }, { status: 500 });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/link-graph' });
export const POST = withErrorHandling(POSTHandler, { route: '/api/link-graph' });
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
