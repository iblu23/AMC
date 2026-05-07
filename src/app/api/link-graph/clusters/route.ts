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
// GET - List clusters or get cluster details
// ============================================================================

const querySchema = z.object({
    cluster_type: z.enum(['procedure', 'location', 'doctor', 'topic', 'service', 'patient_journey']).optional(),
    locale: z.string().length(2).default('pl'),
    slug: z.string().optional(),
    with_members: z.enum(['true', 'false']).default('false'),
    limit: z.coerce.number().min(1).max(50).default(20),
});

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const url = request.nextUrl;
        const params = querySchema.parse(Object.fromEntries(url.searchParams));

        // Get single cluster by slug
        if (params.slug) {
            const cluster = await linkGraphService.getClusterBySlug(params.slug, params.locale);
            if (!cluster) {
                return NextResponse.json({ success: false, error: 'Cluster not found' }, { status: 404 });
            }

            const response: Record<string, unknown> = { cluster };

            if (params.with_members === 'true') {
                const members = await linkGraphService.getClusterMembers(cluster.id);
                response.members = members;
            }

            return NextResponse.json({ success: true, data: response });
        }

        // List clusters by type
        if (params.cluster_type) {
            const clusters = await linkGraphService.getClustersByType(
                params.cluster_type,
                params.locale,
                params.limit
            );
            return NextResponse.json({ success: true, data: { clusters } });
        }

        // Default: return all clusters (limited)
        const clusters = await linkGraphService.getClustersByType('topic', params.locale, params.limit);
        return NextResponse.json({ success: true, data: { clusters } });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return validationErrorResponse({
                route: '/api/link-graph/clusters',
                message: 'Invalid query parameters',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }
        log.error('Cluster query error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to fetch clusters' }, { status: 500 });
    }
}

// ============================================================================
// POST - Create cluster or add node to cluster
// ============================================================================

const createClusterSchema = z.object({
    action: z.literal('create_cluster'),
    cluster_type: z.enum(['procedure', 'location', 'doctor', 'topic', 'service', 'patient_journey']),
    name: z.string().min(1).max(255),
    slug: z.string().min(1).max(255),
    description: z.string().optional(),
    locale: z.string().length(2).default('pl'),
    primary_keyword: z.string().optional(),
    parent_cluster_id: z.number().positive().optional(),
});

const addNodeSchema = z.object({
    action: z.literal('add_node'),
    cluster_id: z.number().positive(),
    node_id: z.number().positive(),
    membership_type: z.enum(['pillar', 'spoke', 'related', 'gateway']).default('spoke'),
    relevance_score: z.number().min(0).max(100).optional(),
});

const removeNodeSchema = z.object({
    action: z.literal('remove_node'),
    cluster_id: z.number().positive(),
    node_id: z.number().positive(),
});

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const adminId = auth.user?.id ?? 0;

    try {
        const body = await request.json();
        const action = body.action;

        // Create cluster
        if (action === 'create_cluster') {
            const parsed = createClusterSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph/clusters',
                    message: 'Invalid create_cluster request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const id = await linkGraphService.createCluster({
                clusterType: parsed.data.cluster_type,
                name: parsed.data.name,
                slug: parsed.data.slug,
                description: parsed.data.description,
                locale: parsed.data.locale,
                primaryKeyword: parsed.data.primary_keyword,
                parentClusterId: parsed.data.parent_cluster_id,
            });

            log.info('Content cluster created', {
                clusterId: id,
                clusterType: parsed.data.cluster_type,
                slug: parsed.data.slug,
                adminId,
            });

            return NextResponse.json({ success: true, data: { id } }, { status: 201 });
        }

        // Add node to cluster
        if (action === 'add_node') {
            const parsed = addNodeSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph/clusters',
                    message: 'Invalid add_node request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const id = await linkGraphService.addNodeToCluster({
                clusterId: parsed.data.cluster_id,
                nodeId: parsed.data.node_id,
                membershipType: parsed.data.membership_type,
                relevanceScore: parsed.data.relevance_score,
            });

            if (id === 0) {
                return NextResponse.json(
                    { success: false, error: 'Node already in cluster or invalid IDs' },
                    { status: 409 }
                );
            }

            log.info('Node added to cluster', {
                membershipId: id,
                clusterId: parsed.data.cluster_id,
                nodeId: parsed.data.node_id,
                adminId,
            });

            return NextResponse.json({ success: true, data: { id } }, { status: 201 });
        }

        // Remove node from cluster
        if (action === 'remove_node') {
            const parsed = removeNodeSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph/clusters',
                    message: 'Invalid remove_node request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const success = await linkGraphService.removeNodeFromCluster(
                parsed.data.cluster_id,
                parsed.data.node_id
            );

            if (!success) {
                return NextResponse.json(
                    { success: false, error: 'Membership not found' },
                    { status: 404 }
                );
            }

            log.info('Node removed from cluster', {
                clusterId: parsed.data.cluster_id,
                nodeId: parsed.data.node_id,
                adminId,
            });

            return NextResponse.json({ success: true, data: { removed: true } });
        }

        return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
    } catch (error) {
        log.error('Cluster POST error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to process request' }, { status: 500 });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/link-graph/clusters' });
export const POST = withErrorHandling(POSTHandler, { route: '/api/link-graph/clusters' });
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
