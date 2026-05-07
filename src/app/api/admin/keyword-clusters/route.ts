/**
 * Keyword Clusters API
 *
 * CRUD for structured keyword cluster management.
 * Includes cannibalization detection on POST.
 *
 * @path /api/admin/keyword-clusters
 * @methods GET, POST
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { asc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { keywordClusters } from '@/db/schema';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const COMPETITION_LEVELS = ['low', 'medium', 'high'] as const;
const ENTITY_TYPES = ['procedure', 'staff', 'news', 'patient_content'] as const;

const createSchema = z.object({
    clusterName: z.string().trim().min(1).max(200),
    primaryKeyword: z.string().trim().min(1).max(300),
    variants: z.array(z.string().trim().min(1).max(300)).max(50).default([]),
    entityType: z.enum(ENTITY_TYPES).optional().nullable(),
    locationId: z.number().int().positive().optional().nullable(),
    assignedContentLocationId: z.number().int().positive().optional().nullable(),
    searchVolumeEstimate: z.number().int().min(0).optional().nullable(),
    competitionLevel: z.enum(COMPETITION_LEVELS).optional().nullable(),
});

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const { searchParams } = new URL(request.url);
        const entityType = searchParams.get('entityType');
        const locationId = searchParams.get('locationId');
        const search = searchParams.get('search');
        const limit = Math.min(parseInt(searchParams.get('limit') ?? '100'), 500);
        const offset = parseInt(searchParams.get('offset') ?? '0');

        let query = db
            .select()
            .from(keywordClusters)
            .where(
                search
                    ? or(
                          ilike(keywordClusters.clusterName, `%${search}%`),
                          ilike(keywordClusters.primaryKeyword, `%${search}%`)
                      )
                    : undefined
            )
            .orderBy(asc(keywordClusters.clusterName))
            .$dynamic();

        if (entityType) {
            query = query.where(eq(keywordClusters.entityType, entityType));
        }
        if (locationId) {
            const lid = parseInt(locationId, 10);
            if (Number.isFinite(lid)) {
                query = query.where(eq(keywordClusters.locationId, lid));
            }
        }

        const rows = await query.limit(limit).offset(offset);

        const [totalResult] = await db
            .select({ count: sql<number>`count(*)::int` })
            .from(keywordClusters);

        return NextResponse.json({
            success: true,
            data: rows,
            meta: { total: totalResult?.count ?? 0, limit, offset },
        });
    },
    { route: '/api/admin/keyword-clusters' }
);

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const body: unknown = await request.json();
        const parsed = createSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        const d = parsed.data;

        // Cannibalization check: warn if primary keyword already exists in another cluster
        const existing = await db
            .select({ id: keywordClusters.id, clusterName: keywordClusters.clusterName })
            .from(keywordClusters)
            .where(eq(keywordClusters.primaryKeyword, d.primaryKeyword))
            .limit(5);

        const cannibalizationWarning =
            existing.length > 0
                ? existing.map((c) => `Cluster "${c.clusterName}" (id:${c.id})`)
                : null;

        const inserted = await db
            .insert(keywordClusters)
            .values({
                clusterName: d.clusterName,
                primaryKeyword: d.primaryKeyword,
                variants: d.variants,
                entityType: d.entityType ?? null,
                locationId: d.locationId ?? null,
                assignedContentLocationId: d.assignedContentLocationId ?? null,
                searchVolumeEstimate: d.searchVolumeEstimate ?? null,
                competitionLevel: d.competitionLevel ?? null,
            })
            .returning();

        logger.info('Keyword cluster created', {
            id: inserted[0]?.id,
            primaryKeyword: d.primaryKeyword,
            adminId: auth.user.id,
        });

        return NextResponse.json(
            {
                success: true,
                data: inserted[0],
                ...(cannibalizationWarning && {
                    warning: `Primary keyword already used in: ${cannibalizationWarning.join(', ')}`,
                }),
            },
            { status: 201 }
        );
    },
    { route: '/api/admin/keyword-clusters' }
);
