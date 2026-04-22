import { NextRequest } from 'next/server';
import { desc, gte, eq, sql } from 'drizzle-orm';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { seoLinkIssues, seoDigestLog } from '@/db/schema';
import { log } from '@/lib/logger';
import { runLinkScan } from '@/lib/seoLinkScanner';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/weekly-digest';

async function buildDigestPayload(periodStart: Date, periodEnd: Date) {
    const [currentIssues, newInPeriod, resolvedInPeriod, byEntity] = await Promise.all([
        db
            .select({ count: sql<number>`count(*)::int` })
            .from(seoLinkIssues)
            .where(eq(seoLinkIssues.isResolved, 0)),
        db
            .select({ count: sql<number>`count(*)::int` })
            .from(seoLinkIssues)
            .where(gte(seoLinkIssues.firstSeenAt, periodStart)),
        db
            .select({ count: sql<number>`count(*)::int` })
            .from(seoLinkIssues)
            .where(
                sql`${seoLinkIssues.resolvedAt} >= ${periodStart} AND ${seoLinkIssues.resolvedAt} <= ${periodEnd}`
            ),
        db
            .select({
                sourceEntity: seoLinkIssues.sourceEntity,
                issueType: seoLinkIssues.issueType,
                count: sql<number>`count(*)::int`,
            })
            .from(seoLinkIssues)
            .where(eq(seoLinkIssues.isResolved, 0))
            .groupBy(seoLinkIssues.sourceEntity, seoLinkIssues.issueType),
    ]);

    const total = currentIssues[0]?.count ?? 0;
    const newCount = newInPeriod[0]?.count ?? 0;
    const resolvedCount = resolvedInPeriod[0]?.count ?? 0;

    let brokenLinks = 0;
    let soft404s = 0;
    let orphanPages = 0;
    const topAffected: Record<string, number> = {};

    for (const r of byEntity) {
        if (r.issueType === 'broken_internal_link') brokenLinks += r.count;
        if (r.issueType === 'soft_404') soft404s += r.count;
        if (r.issueType === 'orphan_page') orphanPages += r.count;
        topAffected[r.sourceEntity] = (topAffected[r.sourceEntity] ?? 0) + r.count;
    }

    const topAffectedEntities = Object.entries(topAffected)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([entity, count]) => ({ entity, count }));

    return { total, newCount, resolvedCount, brokenLinks, soft404s, orphanPages, topAffectedEntities };
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const recentDigests = await db
            .select()
            .from(seoDigestLog)
            .orderBy(desc(seoDigestLog.digestPeriodStart))
            .limit(12);

        const periodEnd = new Date();
        const periodStart = new Date(periodEnd.getTime() - 7 * 24 * 60 * 60 * 1000);

        const current = await buildDigestPayload(periodStart, periodEnd);

        return success({
            current: {
                periodStart: periodStart.toISOString(),
                periodEnd: periodEnd.toISOString(),
                ...current,
            },
            history: recentDigests,
        });
    } catch (e) {
        log.error('Failed to build weekly digest', { route: ROUTE, error: e });
        return error('Failed to build weekly digest', 500);
    }
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const scanResult = await runLinkScan();

        const periodEnd = new Date();
        const periodStart = new Date(periodEnd.getTime() - 7 * 24 * 60 * 60 * 1000);

        const payload = await buildDigestPayload(periodStart, periodEnd);

        const [inserted] = await db
            .insert(seoDigestLog)
            .values({
                digestPeriodStart: periodStart,
                digestPeriodEnd: periodEnd,
                totalIssues: payload.total,
                newIssues: scanResult.newIssues,
                resolvedIssues: scanResult.resolvedIssues,
                brokenLinks: payload.brokenLinks,
                soft404s: payload.soft404s,
                orphanPages: payload.orphanPages,
                topAffectedEntities: payload.topAffectedEntities,
                triggeredBy: 'manual',
                triggeredByAdminId: auth.user.id ?? null,
            })
            .returning();

        log.info('Weekly SEO digest generated', {
            route: ROUTE,
            adminId: auth.user.id,
            totalIssues: payload.total,
            newIssues: scanResult.newIssues,
        });

        return success({
            digest: inserted,
            scan: scanResult,
        });
    } catch (e) {
        log.error('Failed to generate weekly digest', { route: ROUTE, error: e });
        return error('Failed to generate weekly digest', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
