import { NextRequest } from 'next/server';
import { desc, eq } from 'drizzle-orm';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { bulkActionLog } from '@/db/schema';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/bulk/changelog';
const PAGE_SIZE = 50;

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = request.nextUrl;
    const format = searchParams.get('format');
    const offsetParam = searchParams.get('offset');
    const offset = Math.max(0, Number(offsetParam ?? 0));

    try {
        const rows = await db
            .select()
            .from(bulkActionLog)
            .orderBy(desc(bulkActionLog.createdAt))
            .limit(format === 'json' ? 1000 : PAGE_SIZE)
            .offset(format === 'json' ? 0 : offset);

        if (format === 'json') {
            const json = JSON.stringify(rows, null, 2);
            return new Response(json, {
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Disposition': `attachment; filename="bulk-changelog-${new Date().toISOString().slice(0, 10)}.json"`,
                },
            });
        }

        return success({ rows, offset, pageSize: PAGE_SIZE });
    } catch (e) {
        log.error('Changelog fetch failed', { route: ROUTE, error: e });
        return error('Failed to load changelog', 500);
    }
}

async function DELETEHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = request.nextUrl;
    const idParam = searchParams.get('id');
    if (!idParam || isNaN(Number(idParam))) {
        return error('`id` query param required', 400);
    }

    try {
        await db.delete(bulkActionLog).where(eq(bulkActionLog.id, Number(idParam)));
        return success({ deleted: true, id: Number(idParam) });
    } catch (e) {
        log.error('Changelog delete failed', { route: ROUTE, error: e });
        return error('Failed to delete changelog entry', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const DELETE = withErrorHandling(DELETEHandler, { route: ROUTE });
