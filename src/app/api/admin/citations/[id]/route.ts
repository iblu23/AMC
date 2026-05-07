/**
 * Citation Source [id] API
 *
 * GET / PUT / DELETE a single citation source.
 *
 * @path /api/admin/citations/[id]
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { citationSources } from '@/db/schema';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const updateSchema = z.object({
    name: z.string().trim().min(1).max(200).optional(),
    url: z.string().trim().url().max(500).optional(),
    category: z.enum(['medical', 'general', 'local']).optional(),
    napStatus: z.enum(['consistent', 'inconsistent', 'unchecked']).optional(),
    listedName: z.string().trim().max(300).optional().nullable(),
    listedPhone: z.string().trim().max(50).optional().nullable(),
    listedAddress: z.string().trim().max(500).optional().nullable(),
    notes: z.string().trim().max(1000).optional().nullable(),
    isMonitored: z.boolean().optional(),
    orderIndex: z.number().int().optional(),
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

        const rows = await db.select().from(citationSources).where(eq(citationSources.id, id));
        if (!rows[0]) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

        return NextResponse.json({ success: true, data: rows[0] });
    },
    { route: '/api/admin/citations/[id]' }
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
        const now = new Date();

        const patch: Partial<typeof citationSources.$inferInsert> = {
            ...(d.name !== undefined && { name: d.name }),
            ...(d.url !== undefined && { url: d.url }),
            ...(d.category !== undefined && { category: d.category }),
            ...(d.napStatus !== undefined && { napStatus: d.napStatus }),
            ...(d.listedName !== undefined && { listedName: d.listedName }),
            ...(d.listedPhone !== undefined && { listedPhone: d.listedPhone }),
            ...(d.listedAddress !== undefined && { listedAddress: d.listedAddress }),
            ...(d.notes !== undefined && { notes: d.notes }),
            ...(d.isMonitored !== undefined && { isMonitored: d.isMonitored ? 1 : 0 }),
            ...(d.orderIndex !== undefined && { orderIndex: d.orderIndex }),
            lastCheckedAt: d.napStatus !== undefined ? now : undefined,
            updatedAt: now,
        };

        const updated = await db
            .update(citationSources)
            .set(patch)
            .where(eq(citationSources.id, id))
            .returning();

        if (!updated[0]) {
            return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
        }

        logger.info('Citation source updated', { id, adminId: auth.user.id });
        return NextResponse.json({ success: true, data: updated[0] });
    },
    { route: '/api/admin/citations/[id]' }
);

export const DELETE = withErrorHandling(
    async (request: NextRequest, ctx: Ctx) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const { id: rawId } = await ctx.params;
        const id = resolveId(rawId);
        if (!id) return NextResponse.json({ success: false, error: 'Invalid id' }, { status: 400 });

        const deleted = await db
            .delete(citationSources)
            .where(eq(citationSources.id, id))
            .returning({ id: citationSources.id });

        if (!deleted[0]) {
            return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
        }

        logger.info('Citation source deleted', { id, adminId: auth.user.id });
        return NextResponse.json({ success: true, data: { id } });
    },
    { route: '/api/admin/citations/[id]' }
);
