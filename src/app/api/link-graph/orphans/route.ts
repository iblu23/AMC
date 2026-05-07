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
// GET - List orphan nodes
// ============================================================================

const querySchema = z.object({
    limit: z.coerce.number().min(1).max(100).default(20),
    include_potential_sources: z.enum(['true', 'false']).default('false'),
});

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const url = request.nextUrl;
        const params = querySchema.parse(Object.fromEntries(url.searchParams));

        const orphans = await linkGraphService.getOrphanNodes(params.limit);

        const responseData: Record<string, unknown> = {
            orphans,
            count: orphans.length,
        };

        // Optionally include potential link sources for each orphan
        if (params.include_potential_sources === 'true') {
            const orphansWithSources = await Promise.all(
                orphans.map(async (orphan) => {
                    // Get hubs and cornerstone nodes as potential link sources
                    const hubs = await linkGraphService.getHubNodes(10);
                    const cornerstones = await linkGraphService.getCornerstoneNodes(10);

                    // Get clusters this orphan could belong to
                    const clusters = await linkGraphService.getNodeClusters(orphan.id);

                    // Get related cluster members as potential link sources
                    const clusterMembers: Array<{ nodeId: number; relevance: number }> = [];
                    for (const cluster of clusters.slice(0, 3)) {
                        const members = await linkGraphService.getClusterMembers(cluster.id);
                        for (const member of members.slice(0, 5)) {
                            if (member.node.id !== orphan.id) {
                                clusterMembers.push({
                                    nodeId: member.node.id,
                                    relevance: member.membership.relevanceScore,
                                });
                            }
                        }
                    }

                    return {
                        ...orphan,
                        potentialSources: {
                            hubs: hubs.map(h => ({ nodeId: h.id, title: h.title, authority: h.authorityScore })),
                            cornerstones: cornerstones.map(c => ({ nodeId: c.id, title: c.title, authority: c.authorityScore })),
                            clusterMembers: clusterMembers.slice(0, 10),
                        },
                        recommendedAction: orphan.clickDepth > 4
                            ? 'add_navigational_links'
                            : orphan.authorityScore > 60
                                ? 'promote_to_spoke'
                                : 'add_contextual_links',
                    };
                })
            );

            responseData.orphans = orphansWithSources;
        }

        return NextResponse.json({
            success: true,
            data: responseData,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return validationErrorResponse({
                route: '/api/link-graph/orphans',
                message: 'Invalid query parameters',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }
        log.error('Orphans query error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to fetch orphans' }, { status: 500 });
    }
}

// ============================================================================
// POST - Resolve orphan or run detection
// ============================================================================

const resolveOrphanSchema = z.object({
    action: z.literal('resolve'),
    node_id: z.number().positive(),
    detection_id: z.number().positive(),
    resolution_action: z.enum(['added_links', 'promoted_to_hub', 'merged_content', 'deprecated', 'marked_intentional']),
    added_source_node_ids: z.array(z.number().positive()).optional(),
});

const runDetectionSchema = z.object({
    action: z.literal('run_detection'),
    dry_run: z.boolean().default(true),
    min_incoming_links: z.number().min(0).default(1),
    max_click_depth: z.number().min(1).default(5),
});

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const adminId = auth.user?.id ?? 0;

    try {
        const body = await request.json();
        const action = body.action;

        // Resolve orphan
        if (action === 'resolve') {
            const parsed = resolveOrphanSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph/orphans',
                    message: 'Invalid resolve request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            // If links were added, create the edges
            if (parsed.data.added_source_node_ids && parsed.data.added_source_node_ids.length > 0) {
                for (const sourceId of parsed.data.added_source_node_ids) {
                    await linkGraphService.createEdge({
                        sourceNodeId: sourceId,
                        targetNodeId: parsed.data.node_id,
                        linkType: 'orphan_rescue',
                        anchorText: 'Related content',
                        relevanceScore: 70,
                        isAutoGenerated: true,
                    });
                }
            }

            const success = await linkGraphService.resolveOrphan(
                parsed.data.detection_id,
                parsed.data.node_id,
                parsed.data.resolution_action,
                adminId
            );

            if (!success) {
                return NextResponse.json(
                    { success: false, error: 'Orphan detection record not found' },
                    { status: 404 }
                );
            }

            log.info('Orphan resolved', {
                detectionId: parsed.data.detection_id,
                nodeId: parsed.data.node_id,
                resolutionAction: parsed.data.resolution_action,
                adminId,
            });

            return NextResponse.json({ success: true, data: { resolved: true } });
        }

        // Run orphan detection
        if (action === 'run_detection') {
            const parsed = runDetectionSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/link-graph/orphans',
                    message: 'Invalid run_detection request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            // Get all nodes to analyze
            const nodes = await linkGraphService.queryNodes({ limit: 1000 });
            const orphansDetected: Array<{
                nodeId: number;
                reason: string;
                incomingLinks: number;
                clickDepth: number;
                authorityScore: number;
            }> = [];

            for (const node of nodes) {
                const { incoming } = await linkGraphService.getAllEdgesForNode(node.id);

                // Check orphan criteria
                let isOrphan = false;
                let reason = '';

                if (incoming.length === 0) {
                    isOrphan = true;
                    reason = 'no_incoming_links';
                } else if (incoming.length < parsed.data.min_incoming_links) {
                    isOrphan = true;
                    reason = 'few_incoming_links';
                } else if (node.clickDepth > parsed.data.max_click_depth) {
                    isOrphan = true;
                    reason = 'deep_click_depth';
                }

                if (isOrphan) {
                    orphansDetected.push({
                        nodeId: node.id,
                        reason,
                        incomingLinks: incoming.length,
                        clickDepth: node.clickDepth,
                        authorityScore: node.authorityScore,
                    });

                    // Record in database if not dry run
                    if (!parsed.data.dry_run) {
                        await linkGraphService.recordOrphanDetection(node.id, reason, {
                            incomingLinkCount: incoming.length,
                            outgoingLinkCount: (await linkGraphService.getAllEdgesForNode(node.id)).outgoing.length,
                            clickDepth: node.clickDepth,
                            authorityScore: node.authorityScore,
                        });
                    }
                }
            }

            log.info('Orphan detection completed', {
                dryRun: parsed.data.dry_run,
                detectedCount: orphansDetected.length,
                adminId,
            });

            return NextResponse.json({
                success: true,
                data: {
                    dryRun: parsed.data.dry_run,
                    detected: orphansDetected.length,
                    orphans: orphansDetected,
                },
            });
        }

        return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
    } catch (error) {
        log.error('Orphans POST error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to process request' }, { status: 500 });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/link-graph/orphans' });
export const POST = withErrorHandling(POSTHandler, { route: '/api/link-graph/orphans' });
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
