/**
 * Keyword Cluster [id] API
 *
 * GET / PUT / DELETE a single keyword cluster.
 *
 * @path /api/admin/keyword-clusters/[id]
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { keywordClusters } from '@/db/schema';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const COMPETITION_LEVELS = ['low', 'medium', 'high'] as const;
const ENTITY_TYPES = ['procedure', 'staff', 'news', 'patient_content'] as const;

const updateSchema = z.object({
    clusterName: z.string().trim().min(1).max(200).optional(),
    primaryKeyword: z.string().trim().min(1).max(300).optional(),
    variants: z.array(z.string().trim().min(1).max(300)).max(50).optional(),
    entityType: z.enum(ENTITY_TYPES).optional().nullable(),
    locationId: z.number().int().positive().optional().nullable(),
    assignedContentLocationId: z.number().int().positive().optional().nullable(),
    searchVolumeEstimate: z.number().int().min(0).optional().nullable(),
    competitionLevel: z.enum(COMPETITION_LEVELS).optional().nullable(),
    isActive: z.boolean().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

function resolveId(raw: string): number | null {
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : null;
}

export const GET = withErrorHandling(
    async (request: NextRequest, ctx: Ctx) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const { id: rawId } = await ctx.params;
        const id = resolveId(rawId);
        if (!id) return NextResponse.json({ success: false, error: 'Invalid id' }, { status: 400 });

        const rows = await db.select().from(keywordClusters).where(eq(keywordClusters.id, id));
        if (!rows[0]) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

        return NextResponse.json({ success: true, data: rows[0] });
    },
    { route: '/api/admin/keyword-clusters/[id]' }
);

export const PUT = withErrorHandling(
    async (request: NextRequest, ctx: Ctx) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const { id: rawId } = await ctx.params;
        const id = resolveId(rawId);
        if (!id) return NextResponse.json({ success: false, error: 'Invalid id' }, { status: 400 });

        const body: unknown = await request.json();
        const parsed = updateSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        const d = parsed.data;
        const patch: Partial<typeof keywordClusters.$inferInsert> = {
            ...(d.clusterName !== undefined && { clusterName: d.clusterName }),
            ...(d.primaryKeyword !== undefined && { primaryKeyword: d.primaryKeyword }),
            ...(d.variants !== undefined && { variants: d.variants }),
            ...(d.entityType !== undefined && { entityType: d.entityType }),
            ...(d.locationId !== undefined && { locationId: d.locationId }),
            ...(d.assignedContentLocationId !== undefined && {
                assignedContentLocationId: d.assignedContentLocationId,
            }),
            ...(d.searchVolumeEstimate !== undefined && {
                searchVolumeEstimate: d.searchVolumeEstimate,
            }),
            ...(d.competitionLevel !== undefined && { competitionLevel: d.competitionLevel }),
            ...(d.isActive !== undefined && { isActive: d.isActive ? 1 : 0 }),
            updatedAt: new Date(),
        };

        const updated = await db
            .update(keywordClusters)
            .set(patch)
            .where(eq(keywordClusters.id, id))
            .returning();

        if (!updated[0]) {
            return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
        }

        logger.info('Keyword cluster updated', { id, adminId: auth.user.id });
        return NextResponse.json({ success: true, data: updated[0] });
    },
    { route: '/api/admin/keyword-clusters/[id]' }
);

export const DELETE = withErrorHandling(
    async (request: NextRequest, ctx: Ctx) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const { id: rawId } = await ctx.params;
        const id = resolveId(rawId);
        if (!id) return NextResponse.json({ success: false, error: 'Invalid id' }, { status: 400 });

        const deleted = await db
            .delete(keywordClusters)
            .where(eq(keywordClusters.id, id))
            .returning({ id: keywordClusters.id });

        if (!deleted[0]) {
            return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
        }

        logger.info('Keyword cluster deleted', { id, adminId: auth.user.id });
        return NextResponse.json({ success: true, data: { id } });
    },
    { route: '/api/admin/keyword-clusters/[id]' }
);
