/**
 * Citation Sources API
 *
 * CRUD for directory NAP consistency tracking.
 *
 * @path /api/admin/citations
 * @methods GET, POST
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { asc } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { citationSources } from '@/db/schema';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const createSchema = z.object({
    name: z.string().trim().min(1).max(200),
    url: z.string().trim().url().max(500),
    category: z.enum(['medical', 'general', 'local']).default('general'),
    notes: z.string().trim().max(1000).optional().nullable(),
    isMonitored: z.boolean().default(true),
    orderIndex: z.number().int().optional().default(0),
});

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const rows = await db
            .select()
            .from(citationSources)
            .orderBy(asc(citationSources.orderIndex), asc(citationSources.name));

        return NextResponse.json({ success: true, data: rows });
    },
    { route: '/api/admin/citations' }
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
        const inserted = await db
            .insert(citationSources)
            .values({
                name: d.name,
                url: d.url,
                category: d.category,
                notes: d.notes ?? null,
                isMonitored: d.isMonitored ? 1 : 0,
                orderIndex: d.orderIndex,
            })
            .returning();

        logger.info('Citation source created', {
            id: inserted[0]?.id,
            url: d.url,
            adminId: auth.user.id,
        });

        return NextResponse.json({ success: true, data: inserted[0] }, { status: 201 });
    },
    { route: '/api/admin/citations' }
);
