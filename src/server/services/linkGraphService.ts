/**
 * Internal Link Graph Service
 * Database operations for the link graph engine
 */

import { db } from '@/db/drizzle';
import {
    linkGraphNodes,
    linkGraphEdges,
    contentClusters,
    clusterMemberships,
    orphanDetectionLog,
    autoLinkRecommendations,
    linkGraphComputationQueue,
} from '@/db/schema';
import {
    eq,
    and,
    desc,
    asc,
    sql,
    count,
    avg,
} from 'drizzle-orm';
import type {
    LinkGraphNode,
    LinkGraphEdge,
    ContentCluster,
    ClusterMembership,
    AutoLinkRecommendation,
    ClusterType,
    LinkType,
    MembershipType,
    RecommendationType,
    GraphQueryOptions,
} from '@/lib/internalLinkGraph';

// ============================================================================
// NODE OPERATIONS
// ============================================================================

export async function createNode(data: {
    entityType: string;
    entityId: number;
    locale: string;
    urlPath: string;
    title?: string;
    metaDescription?: string;
    topicKeywords?: string[];
    isCornerstone?: boolean;
}): Promise<number> {
    const [record] = await db
        .insert(linkGraphNodes)
        .values({
            entityType: data.entityType,
            entityId: data.entityId,
            locale: data.locale,
            urlPath: data.urlPath,
            title: data.title ?? null,
            metaDescription: data.metaDescription ?? null,
            topicKeywords: data.topicKeywords ?? [],
            isCornerstone: data.isCornerstone ? 1 : 0,
        })
        .returning({ id: linkGraphNodes.id });

    return record.id;
}

export async function getNodeById(id: number): Promise<LinkGraphNode | null> {
    const [record] = await db
        .select()
        .from(linkGraphNodes)
        .where(eq(linkGraphNodes.id, id))
        .limit(1);

    return record ? normalizeNode(record) : null;
}

export async function getNodeByEntity(
    entityType: string,
    entityId: number,
    locale: string
): Promise<LinkGraphNode | null> {
    const [record] = await db
        .select()
        .from(linkGraphNodes)
        .where(
            and(
                eq(linkGraphNodes.entityType, entityType),
                eq(linkGraphNodes.entityId, entityId),
                eq(linkGraphNodes.locale, locale)
            )
        )
        .limit(1);

    return record ? normalizeNode(record) : null;
}

export async function updateNode(
    id: number,
    updates: Partial<{
        title: string;
        metaDescription: string;
        topicKeywords: string[];
        authorityScore: number;
        pagerankScore: number;
        clickDepth: number;
        wordCount: number;
        isOrphan: boolean;
        isHub: boolean;
        isCornerstone: boolean;
        pageviews30d: number;
        avgTimeOnPage: number;
        bounceRate: number;
    }>
): Promise<boolean> {
    const setData: Record<string, unknown> = {};

    if (updates.title !== undefined) setData.title = updates.title;
    if (updates.metaDescription !== undefined) setData.metaDescription = updates.metaDescription;
    if (updates.topicKeywords !== undefined) setData.topicKeywords = updates.topicKeywords;
    if (updates.authorityScore !== undefined) setData.authorityScore = updates.authorityScore;
    if (updates.pagerankScore !== undefined) setData.pagerankScore = updates.pagerankScore;
    if (updates.clickDepth !== undefined) setData.clickDepth = updates.clickDepth;
    if (updates.wordCount !== undefined) setData.wordCount = updates.wordCount;
    if (updates.isOrphan !== undefined) setData.isOrphan = updates.isOrphan ? 1 : 0;
    if (updates.isHub !== undefined) setData.isHub = updates.isHub ? 1 : 0;
    if (updates.isCornerstone !== undefined) setData.isCornerstone = updates.isCornerstone ? 1 : 0;
    if (updates.pageviews30d !== undefined) setData.pageviews30d = updates.pageviews30d;
    if (updates.avgTimeOnPage !== undefined) setData.avgTimeOnPage = updates.avgTimeOnPage;
    if (updates.bounceRate !== undefined) setData.bounceRate = updates.bounceRate;

    setData.lastUpdatedAt = sql`CURRENT_TIMESTAMP`;

    const result = await db
        .update(linkGraphNodes)
        .set(setData)
        .where(eq(linkGraphNodes.id, id))
        .returning({ id: linkGraphNodes.id });

    return result.length > 0;
}

export async function queryNodes(options: GraphQueryOptions): Promise<LinkGraphNode[]> {
    const conditions = [];

    if (options.entityType) {
        conditions.push(eq(linkGraphNodes.entityType, options.entityType));
    }
    if (options.locale) {
        conditions.push(eq(linkGraphNodes.locale, options.locale));
    }
    if (options.isOrphan !== undefined) {
        conditions.push(eq(linkGraphNodes.isOrphan, options.isOrphan ? 1 : 0));
    }
    if (options.isHub !== undefined) {
        conditions.push(eq(linkGraphNodes.isHub, options.isHub ? 1 : 0));
    }
    if (options.isCornerstone !== undefined) {
        conditions.push(eq(linkGraphNodes.isCornerstone, options.isCornerstone ? 1 : 0));
    }
    if (options.minAuthorityScore !== undefined) {
        conditions.push(sql`${linkGraphNodes.authorityScore} >= ${options.minAuthorityScore}`);
    }
    if (options.maxClickDepth !== undefined) {
        conditions.push(sql`${linkGraphNodes.clickDepth} <= ${options.maxClickDepth}`);
    }

    let query = db
        .select()
        .from(linkGraphNodes)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(linkGraphNodes.authorityScore));

    if (options.limit) {
        query = query.limit(options.limit);
    }
    if (options.offset) {
        query = query.offset(options.offset);
    }

    const records = await query;
    return records.map(normalizeNode);
}

export async function getOrphanNodes(limit = 50): Promise<LinkGraphNode[]> {
    const records = await db
        .select()
        .from(linkGraphNodes)
        .where(eq(linkGraphNodes.isOrphan, 1))
        .orderBy(asc(linkGraphNodes.authorityScore))
        .limit(limit);

    return records.map(normalizeNode);
}

export async function getHubNodes(limit = 20): Promise<LinkGraphNode[]> {
    const records = await db
        .select()
        .from(linkGraphNodes)
        .where(eq(linkGraphNodes.isHub, 1))
        .orderBy(desc(linkGraphNodes.authorityScore))
        .limit(limit);

    return records.map(normalizeNode);
}

export async function getCornerstoneNodes(limit = 20): Promise<LinkGraphNode[]> {
    const records = await db
        .select()
        .from(linkGraphNodes)
        .where(eq(linkGraphNodes.isCornerstone, 1))
        .orderBy(desc(linkGraphNodes.authorityScore))
        .limit(limit);

    return records.map(normalizeNode);
}

// ============================================================================
// EDGE (LINK) OPERATIONS
// ============================================================================

export async function createEdge(data: {
    sourceNodeId: number;
    targetNodeId: number;
    linkType: string;
    anchorText?: string;
    relevanceScore?: number;
    isAutoGenerated?: boolean;
}): Promise<number> {
    try {
        const [record] = await db
            .insert(linkGraphEdges)
            .values({
                sourceNodeId: sql`${data.sourceNodeId}`,
                targetNodeId: sql`${data.targetNodeId}`,
                linkType: data.linkType,
                anchorText: data.anchorText ?? null,
                anchorTextHash: data.anchorText ? await hashString(data.anchorText) : null,
                relevanceScore: data.relevanceScore ?? 0,
                isAutoGenerated: data.isAutoGenerated ? 1 : 0,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            } as any)
            .onConflictDoNothing()
            .returning({ id: linkGraphEdges.id });

        return record?.id ?? 0;
    } catch {
        // Link already exists
        return 0;
    }
}

export async function getEdgesFromNode(nodeId: number): Promise<LinkGraphEdge[]> {
    const records = await db
        .select()
        .from(linkGraphEdges)
        .where(and(
            eq(linkGraphEdges.sourceNodeId, nodeId),
            eq(linkGraphEdges.isActive, 1)
        ))
        .orderBy(desc(linkGraphEdges.relevanceScore));

    return records.map(normalizeEdge);
}

export async function getEdgesToNode(nodeId: number): Promise<LinkGraphEdge[]> {
    const records = await db
        .select()
        .from(linkGraphEdges)
        .where(and(
            eq(linkGraphEdges.targetNodeId, nodeId),
            eq(linkGraphEdges.isActive, 1)
        ))
        .orderBy(desc(linkGraphEdges.relevanceScore));

    return records.map(normalizeEdge);
}

export async function getAllEdgesForNode(nodeId: number): Promise<{
    incoming: LinkGraphEdge[];
    outgoing: LinkGraphEdge[];
}> {
    const [incoming, outgoing] = await Promise.all([
        getEdgesToNode(nodeId),
        getEdgesFromNode(nodeId),
    ]);

    return { incoming, outgoing };
}

export async function deleteEdge(id: number): Promise<boolean> {
    const result = await db
        .delete(linkGraphEdges)
        .where(eq(linkGraphEdges.id, id))
        .returning({ id: linkGraphEdges.id });

    return result.length > 0;
}

export async function markEdgeBroken(id: number, isBroken = true): Promise<boolean> {
    const result = await db
        .update(linkGraphEdges)
        .set({
            isBroken: isBroken ? 1 : 0,
            lastValidatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(linkGraphEdges.id, id))
        .returning({ id: linkGraphEdges.id });

    return result.length > 0;
}

// ============================================================================
// CLUSTER OPERATIONS
// ============================================================================

export async function createCluster(data: {
    clusterType: string;
    name: string;
    slug: string;
    description?: string;
    locale: string;
    primaryKeyword?: string;
    parentClusterId?: number;
}): Promise<number> {
    const [record] = await db
        .insert(contentClusters)
        .values({
            clusterType: data.clusterType,
            name: data.name,
            slug: data.slug,
            description: data.description ?? null,
            locale: data.locale,
            primaryKeyword: data.primaryKeyword ?? null,
            parentClusterId: data.parentClusterId ?? null,
        })
        .returning({ id: contentClusters.id });

    return record.id;
}

export async function getClusterById(id: number): Promise<ContentCluster | null> {
    const [record] = await db
        .select()
        .from(contentClusters)
        .where(eq(contentClusters.id, id))
        .limit(1);

    return record ? normalizeCluster(record) : null;
}

export async function getClusterBySlug(slug: string, locale: string): Promise<ContentCluster | null> {
    const [record] = await db
        .select()
        .from(contentClusters)
        .where(
            and(
                eq(contentClusters.slug, slug),
                eq(contentClusters.locale, locale)
            )
        )
        .limit(1);

    return record ? normalizeCluster(record) : null;
}

export async function getClustersByType(
    clusterType: ClusterType,
    locale: string,
    limit = 20
): Promise<ContentCluster[]> {
    const records = await db
        .select()
        .from(contentClusters)
        .where(
            and(
                eq(contentClusters.clusterType, clusterType),
                eq(contentClusters.locale, locale),
                eq(contentClusters.isActive, 1)
            )
        )
        .orderBy(desc(contentClusters.totalAuthority))
        .limit(limit);

    return records.map(normalizeCluster);
}

export async function updateClusterMetrics(id: number): Promise<void> {
    // Recalculate member count and average authority
    const stats = await db
        .select({
            memberCount: count(clusterMemberships.id),
            avgAuthority: avg(clusterMemberships.clusterAuthorityContribution),
        })
        .from(clusterMemberships)
        .where(eq(clusterMemberships.clusterId, id));

    await db
        .update(contentClusters)
        .set({
            memberCount: Number(stats[0]?.memberCount ?? 0),
            avgAuthority: sql`${stats[0]?.avgAuthority ?? 0}`,
        })
        .where(eq(contentClusters.id, id));
}

// ============================================================================
// CLUSTER MEMBERSHIP OPERATIONS
// ============================================================================

export async function addNodeToCluster(data: {
    clusterId: number;
    nodeId: number;
    membershipType: string;
    relevanceScore?: number;
}): Promise<number> {
    try {
        const [record] = await db
            .insert(clusterMemberships)
            .values({
                clusterId: sql`${data.clusterId}`,
                nodeId: sql`${data.nodeId}`,
                membershipType: data.membershipType,
                relevanceScore: data.relevanceScore ?? 0,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            } as any)
            .onConflictDoNothing()
            .returning({ id: clusterMemberships.id });

        if (record?.id) {
            await updateClusterMetrics(data.clusterId);
        }

        return record?.id ?? 0;
    } catch {
        return 0;
    }
}

export async function getClusterMembers(clusterId: number): Promise<Array<{
    node: LinkGraphNode;
    membership: ClusterMembership;
}>> {
    const records = await db
        .select({
            node: linkGraphNodes,
            membership: clusterMemberships,
        })
        .from(clusterMemberships)
        .innerJoin(linkGraphNodes, eq(clusterMemberships.nodeId, linkGraphNodes.id))
        .where(eq(clusterMemberships.clusterId, clusterId))
        .orderBy(desc(clusterMemberships.relevanceScore));

    return records.map(r => ({
        node: normalizeNode(r.node),
        membership: normalizeMembership(r.membership),
    }));
}

export async function getNodeClusters(nodeId: number): Promise<ContentCluster[]> {
    const records = await db
        .select({
            cluster: contentClusters,
        })
        .from(clusterMemberships)
        .innerJoin(contentClusters, eq(clusterMemberships.clusterId, contentClusters.id))
        .where(eq(clusterMemberships.nodeId, nodeId));

    return records.map(r => normalizeCluster(r.cluster));
}

export async function removeNodeFromCluster(clusterId: number, nodeId: number): Promise<boolean> {
    const result = await db
        .delete(clusterMemberships)
        .where(
            and(
                eq(clusterMemberships.clusterId, clusterId),
                eq(clusterMemberships.nodeId, nodeId)
            )
        )
        .returning({ id: clusterMemberships.id });

    if (result.length > 0) {
        await updateClusterMetrics(clusterId);
    }

    return result.length > 0;
}

// ============================================================================
// AUTO-LINK RECOMMENDATIONS
// ============================================================================

export async function createLinkRecommendation(data: {
    sourceNodeId: number;
    targetNodeId: number;
    recommendationType: string;
    suggestedAnchorTexts: string[];
    relevanceScore: number;
    expectedTrafficValue?: number;
    authorityImpact?: number;
}): Promise<number> {
    try {
        const [record] = await db
            .insert(autoLinkRecommendations)
            .values({
                sourceNodeId: sql`${data.sourceNodeId}`,
                targetNodeId: sql`${data.targetNodeId}`,
                recommendationType: data.recommendationType,
                suggestedAnchorTexts: data.suggestedAnchorTexts,
                relevanceScore: data.relevanceScore,
                expectedTrafficValue: data.expectedTrafficValue ?? 0,
                authorityImpact: data.authorityImpact ?? 0,
                expiresAt: sql`CURRENT_TIMESTAMP + INTERVAL '30 days'`,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            } as any)
            .onConflictDoNothing()
            .returning({ id: autoLinkRecommendations.id });

        return record?.id ?? 0;
    } catch {
        return 0;
    }
}

export async function getPendingRecommendations(
    limit = 50,
    minRelevanceScore = 0
): Promise<AutoLinkRecommendation[]> {
    let query = db
        .select()
        .from(autoLinkRecommendations)
        .where(
            and(
                eq(autoLinkRecommendations.status, 'pending'),
                sql`${autoLinkRecommendations.expiresAt} > CURRENT_TIMESTAMP`
            )
        );

    if (minRelevanceScore > 0) {
        query = query.where(sql`${autoLinkRecommendations.relevanceScore} >= ${minRelevanceScore}`);
    }

    const records = await query
        .orderBy(desc(autoLinkRecommendations.relevanceScore))
        .limit(limit);

    return records.map(normalizeRecommendation);
}

export async function updateRecommendationStatus(
    id: number,
    status: 'approved' | 'rejected' | 'implemented',
    adminId: number,
    notes?: string
): Promise<boolean> {
    const result = await db
        .update(autoLinkRecommendations)
        .set({
            status,
            reviewedBy: adminId,
            reviewedAt: sql`CURRENT_TIMESTAMP`,
            implementationNotes: notes ?? null,
        })
        .where(eq(autoLinkRecommendations.id, id))
        .returning({ id: autoLinkRecommendations.id });

    return result.length > 0;
}

// ============================================================================
// ORPHAN DETECTION
// ============================================================================

export async function recordOrphanDetection(
    nodeId: number,
    reason: string,
    metrics: {
        incomingLinkCount: number;
        outgoingLinkCount: number;
        clickDepth: number;
        authorityScore: number;
    }
): Promise<number> {
    const [record] = await db
        .insert(orphanDetectionLog)
        .values({
            nodeId: sql`${nodeId}`,
            detectionReason: reason,
            incomingLinkCount: metrics.incomingLinkCount,
            outgoingLinkCount: metrics.outgoingLinkCount,
            clickDepthAtDetection: metrics.clickDepth,
            authorityScoreAtDetection: metrics.authorityScore,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any)
        .returning({ id: orphanDetectionLog.id });

    // Mark node as orphan
    await db
        .update(linkGraphNodes)
        .set({ isOrphan: 1 })
        .where(eq(linkGraphNodes.id, nodeId));

    return record.id;
}

export async function resolveOrphan(
    detectionId: number,
    nodeId: number,
    resolutionAction: string,
    adminId: number
): Promise<boolean> {
    const result = await db
        .update(orphanDetectionLog)
        .set({
            resolvedAt: sql`CURRENT_TIMESTAMP`,
            resolutionAction,
            resolvedBy: adminId,
        })
        .where(eq(orphanDetectionLog.id, detectionId))
        .returning({ id: orphanDetectionLog.id });

    // Update node orphan status
    const incomingLinks = await getEdgesToNode(nodeId);
    if (incomingLinks.length > 0) {
        await db
            .update(linkGraphNodes)
            .set({ isOrphan: 0 })
            .where(eq(linkGraphNodes.id, nodeId));
    }

    return result.length > 0;
}

// ============================================================================
// GRAPH METRICS
// ============================================================================

export async function getGraphMetrics(): Promise<{
    totalNodes: number;
    totalEdges: number;
    totalClusters: number;
    orphanCount: number;
    hubCount: number;
    cornerstoneCount: number;
    avgAuthority: number;
    byEntityType: Record<string, { count: number; avgAuthority: number }>;
}> {
    const [nodeStats, edgeStats, clusterStats, orphanStats, hubStats, cornerstoneStats, authorityStats] = await Promise.all([
        db.select({ count: count() }).from(linkGraphNodes),
        db.select({ count: count() }).from(linkGraphEdges).where(eq(linkGraphEdges.isActive, 1)),
        db.select({ count: count() }).from(contentClusters).where(eq(contentClusters.isActive, 1)),
        db.select({ count: count() }).from(linkGraphNodes).where(eq(linkGraphNodes.isOrphan, 1)),
        db.select({ count: count() }).from(linkGraphNodes).where(eq(linkGraphNodes.isHub, 1)),
        db.select({ count: count() }).from(linkGraphNodes).where(eq(linkGraphNodes.isCornerstone, 1)),
        db.select({ avg: avg(linkGraphNodes.authorityScore) }).from(linkGraphNodes),
    ]);

    // Get breakdown by entity type
    const byType = await db
        .select({
            entityType: linkGraphNodes.entityType,
            count: count(),
            avgAuthority: avg(linkGraphNodes.authorityScore),
        })
        .from(linkGraphNodes)
        .groupBy(linkGraphNodes.entityType);

    const byEntityType: Record<string, { count: number; avgAuthority: number }> = {};
    for (const row of byType) {
        byEntityType[row.entityType] = {
            count: Number(row.count),
            avgAuthority: Number(row.avgAuthority ?? 0),
        };
    }

    return {
        totalNodes: Number(nodeStats[0]?.count ?? 0),
        totalEdges: Number(edgeStats[0]?.count ?? 0),
        totalClusters: Number(clusterStats[0]?.count ?? 0),
        orphanCount: Number(orphanStats[0]?.count ?? 0),
        hubCount: Number(hubStats[0]?.count ?? 0),
        cornerstoneCount: Number(cornerstoneStats[0]?.count ?? 0),
        avgAuthority: Number(authorityStats[0]?.avg ?? 0),
        byEntityType,
    };
}

// ============================================================================
// COMPUTATION QUEUE
// ============================================================================

export async function queueComputation(
    computationType: string,
    priority = 5,
    params?: Record<string, unknown>
): Promise<number> {
    const [record] = await db
        .insert(linkGraphComputationQueue)
        .values({
            computationType,
            priority,
            jobParams: params ?? {},
        })
        .returning({ id: linkGraphComputationQueue.id });

    return record.id;
}

export async function getNextPendingJob(): Promise<{
    id: number;
    computationType: string;
    jobParams?: Record<string, unknown>;
} | null> {
    const [record] = await db
        .select({
            id: linkGraphComputationQueue.id,
            computationType: linkGraphComputationQueue.computationType,
            jobParams: linkGraphComputationQueue.jobParams,
        })
        .from(linkGraphComputationQueue)
        .where(eq(linkGraphComputationQueue.status, 'pending'))
        .orderBy(asc(linkGraphComputationQueue.priority), asc(linkGraphComputationQueue.createdAt))
        .limit(1);

    if (!record) return null;
    return {
        id: record.id,
        computationType: record.computationType,
        jobParams: record.jobParams ? (record.jobParams as Record<string, unknown>) : undefined,
    };
}

export async function markJobStarted(id: number, workerId: string): Promise<void> {
    await db
        .update(linkGraphComputationQueue)
        .set({
            status: 'running',
            startedAt: sql`CURRENT_TIMESTAMP`,
            processedBy: workerId,
        })
        .where(eq(linkGraphComputationQueue.id, id));
}

export async function markJobCompleted(
    id: number,
    result?: Record<string, unknown>,
    error?: string
): Promise<void> {
    await db
        .update(linkGraphComputationQueue)
        .set({
            status: error ? 'failed' : 'completed',
            completedAt: sql`CURRENT_TIMESTAMP`,
            resultData: result ?? {},
            errorMessage: error ?? null,
        })
        .where(eq(linkGraphComputationQueue.id, id));
}

// ============================================================================
// NORMALIZATION HELPERS
// ============================================================================

function normalizeNode(record: typeof linkGraphNodes.$inferSelect): LinkGraphNode {
    return {
        id: record.id,
        entityType: record.entityType as LinkGraphNode['entityType'],
        entityId: record.entityId,
        locale: record.locale,
        urlPath: record.urlPath,
        title: record.title ?? undefined,
        metaDescription: record.metaDescription ?? undefined,
        contentHash: record.contentHash ?? undefined,
        authorityScore: Number(record.authorityScore),
        pagerankScore: Number(record.pagerankScore),
        clickDepth: record.clickDepth ?? 0,
        wordCount: record.wordCount ?? 0,
        topicKeywords: (record.topicKeywords as string[]) ?? [],
        semanticVector: record.semanticVector ? (record.semanticVector as number[]) : undefined,
        isOrphan: record.isOrphan === 1,
        isHub: record.isHub === 1,
        isCornerstone: record.isCornerstone === 1,
        pageviews30d: record.pageviews30d ?? 0,
        avgTimeOnPage: record.avgTimeOnPage ?? 0,
        bounceRate: Number(record.bounceRate),
        firstSeenAt: record.firstSeenAt.toISOString(),
        lastCrawledAt: record.lastCrawledAt?.toISOString(),
        lastUpdatedAt: record.lastUpdatedAt.toISOString(),
    };
}

function normalizeEdge(record: typeof linkGraphEdges.$inferSelect): LinkGraphEdge {
    return {
        id: record.id,
        sourceNodeId: record.sourceNodeId,
        targetNodeId: record.targetNodeId,
        linkType: record.linkType as LinkType,
        anchorText: record.anchorText ?? undefined,
        isOptimized: record.isOptimized === 1,
        relevanceScore: Number(record.relevanceScore),
        clickProbability: Number(record.clickProbability),
        trafficValue: Number(record.trafficValue),
        authorityFlow: Number(record.authorityFlow),
        isActive: record.isActive === 1,
        isAutoGenerated: record.isAutoGenerated === 1,
        isBroken: record.isBroken === 1,
        createdAt: record.createdAt.toISOString(),
        lastValidatedAt: record.lastValidatedAt?.toISOString(),
        lastClickedAt: record.lastClickedAt?.toISOString(),
    };
}

function normalizeCluster(record: typeof contentClusters.$inferSelect): ContentCluster {
    return {
        id: record.id,
        clusterType: record.clusterType as ClusterType,
        name: record.name,
        slug: record.slug,
        description: record.description ?? undefined,
        locale: record.locale,
        centroidVector: record.centroidVector ? (record.centroidVector as number[]) : undefined,
        topicKeywords: (record.topicKeywords as string[]) ?? [],
        primaryKeyword: record.primaryKeyword ?? undefined,
        memberCount: record.memberCount ?? 0,
        totalAuthority: Number(record.totalAuthority),
        avgAuthority: Number(record.avgAuthority),
        internalLinkDensity: Number(record.internalLinkDensity),
        parentClusterId: record.parentClusterId ?? undefined,
        hierarchyLevel: record.hierarchyLevel ?? 0,
        isActive: record.isActive === 1,
        isAutoGenerated: record.isAutoGenerated === 1,
        createdAt: record.createdAt.toISOString(),
        updatedAt: record.updatedAt.toISOString(),
    };
}

function normalizeMembership(record: typeof clusterMemberships.$inferSelect): ClusterMembership {
    return {
        id: record.id,
        clusterId: record.clusterId,
        nodeId: record.nodeId,
        membershipType: (record.membershipType as MembershipType) ?? 'spoke',
        relevanceScore: Number(record.relevanceScore),
        semanticDistance: Number(record.semanticDistance),
        intraClusterLinks: record.intraClusterLinks ?? 0,
        clusterAuthorityContribution: Number(record.clusterAuthorityContribution),
        joinedAt: record.joinedAt.toISOString(),
    };
}

function normalizeRecommendation(record: typeof autoLinkRecommendations.$inferSelect): AutoLinkRecommendation {
    return {
        id: record.id,
        sourceNodeId: record.sourceNodeId,
        targetNodeId: record.targetNodeId,
        recommendationType: record.recommendationType as RecommendationType,
        suggestedAnchorTexts: (record.suggestedAnchorTexts as string[]) ?? [],
        suggestedContext: record.suggestedContext ?? undefined,
        relevanceScore: Number(record.relevanceScore),
        expectedTrafficValue: Number(record.expectedTrafficValue),
        authorityImpact: Number(record.authorityImpact),
        status: record.status as AutoLinkRecommendation['status'],
        reviewedBy: record.reviewedBy ?? undefined,
        reviewedAt: record.reviewedAt?.toISOString(),
        implementationNotes: record.implementationNotes ?? undefined,
        createdAt: record.createdAt.toISOString(),
        expiresAt: record.expiresAt?.toISOString(),
    };
}

async function hashString(str: string): Promise<string> {
    // Simple hash for deduplication
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash.toString(16);
}
