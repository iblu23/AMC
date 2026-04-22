import { NextRequest } from 'next/server';
import { desc, eq, and, sql } from 'drizzle-orm';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { seoLinkIssues } from '@/db/schema';
import { log } from '@/lib/logger';
import { runLinkScan } from '@/lib/seoLinkScanner';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/link-health';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const sp = request.nextUrl.searchParams;
        const issueType = sp.get('issueType') ?? null;
        const entity = sp.get('entity') ?? null;
        const resolved = sp.get('resolved') === '1' ? 1 : 0;
        const limit = Math.min(200, Math.max(1, Number(sp.get('limit') ?? '100')));
        const offset = Math.max(0, Number(sp.get('offset') ?? '0'));

        const conditions = [eq(seoLinkIssues.isResolved, resolved)];
        if (issueType) conditions.push(eq(seoLinkIssues.issueType, issueType));
        if (entity) conditions.push(eq(seoLinkIssues.sourceEntity, entity));

        const [rows, counts] = await Promise.all([
            db
                .select()
                .from(seoLinkIssues)
                .where(and(...conditions))
                .orderBy(desc(seoLinkIssues.lastSeenAt))
                .limit(limit)
                .offset(offset),
            db
                .select({
                    issueType: seoLinkIssues.issueType,
                    sourceEntity: seoLinkIssues.sourceEntity,
                    count: sql<number>`count(*)::int`,
                })
                .from(seoLinkIssues)
                .where(eq(seoLinkIssues.isResolved, 0))
                .groupBy(seoLinkIssues.issueType, seoLinkIssues.sourceEntity),
        ]);

        const summary = {
            brokenLinks: 0,
            orphanPages: 0,
            byEntity: {} as Record<string, number>,
        };

        for (const c of counts) {
            if (c.issueType === 'broken_internal_link') summary.brokenLinks += c.count;
            if (c.issueType === 'orphan_page') summary.orphanPages += c.count;
            summary.byEntity[c.sourceEntity] = (summary.byEntity[c.sourceEntity] ?? 0) + c.count;
        }

        return success({ issues: rows, total: rows.length, offset, limit, summary });
    } catch (e) {
        log.error('Failed to fetch link health issues', { route: ROUTE, error: e });
        return error('Failed to fetch link health issues', 500);
    }
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        body = {};
    }

    const action = (body as Record<string, unknown>)?.action as string | undefined;

    try {
        if (action === 'resolve') {
            const issueId = Number((body as Record<string, unknown>).issueId);
            if (!issueId || isNaN(issueId)) return error('issueId required', 400);

            await db
                .update(seoLinkIssues)
                .set({
                    isResolved: 1,
                    resolvedAt: new Date(),
                    resolvedBy: auth.user.id ?? null,
                    updatedAt: new Date(),
                })
                .where(eq(seoLinkIssues.id, issueId));

            log.info('SEO link issue resolved', {
                route: ROUTE,
                issueId,
                adminId: auth.user.id,
            });

            return success({ resolved: true, issueId });
        }

        if (action === 'resolve_all') {
            const now = new Date();
            await db
                .update(seoLinkIssues)
                .set({ isResolved: 1, resolvedAt: now, resolvedBy: auth.user.id ?? null, updatedAt: now })
                .where(eq(seoLinkIssues.isResolved, 0));

            log.info('All SEO link issues resolved', { route: ROUTE, adminId: auth.user.id });
            return success({ resolved: true });
        }

        // Default: run scan
        const result = await runLinkScan();
        log.info('SEO link scan complete', {
            route: ROUTE,
            adminId: auth.user.id,
            totalIssues: result.totalIssues,
            newIssues: result.newIssues,
            resolvedIssues: result.resolvedIssues,
            durationMs: result.durationMs,
        });
        return success(result);
    } catch (e) {
        log.error('SEO link health action failed', { route: ROUTE, action, error: e });
        return error('Link health action failed', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
