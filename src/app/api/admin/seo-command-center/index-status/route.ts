import { NextRequest } from 'next/server';

import { db } from '@/db/drizzle';
import { pageIndexStatus } from '@/db/schema';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import {
    isGscConfigured,
    queryGscIndexStatus,
    requestIndexing,
    inspectUrlIndexStatus,
    loadKey,
    getAccessToken,
    GSC_SCOPE,
} from '@/server/integrations/google-search-console/client';
import { eq, and } from 'drizzle-orm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/index-status';

// GET — fetch index status (from cache or GSC)
async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const requestId = request.headers.get('x-request-id') ?? undefined;
    const { searchParams } = new URL(request.url);
    const refresh = searchParams.get('refresh') === '1';
    const pageKey = searchParams.get('pageKey') ?? undefined;

    try {
        // If specific page requested, return cached data or fetch fresh
        if (pageKey) {
            const cached = await db.query.pageIndexStatus.findFirst({
                where: and(
                    eq(pageIndexStatus.pageKey, pageKey),
                    eq(pageIndexStatus.locale, 'pl')
                ),
            });

            if (cached && !refresh) {
                return success({
                    row: cached,
                    source: 'cache',
                    configured: isGscConfigured(),
                });
            }

            // Fetch fresh from GSC if configured
            if (isGscConfigured()) {
                const key = loadKey();
                if (key) {
                    const siteUrl = process.env.GSC_SITE_URL!.trim();
                    const siteOrigin = (() => {
                        try { return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.pl').origin; }
                        catch { return 'https://artmedicalcenter.pl'; }
                    })();

                    const token = await getAccessToken(key, [GSC_SCOPE]);
                    const path = pageKey === 'home' ? '/' : `/${pageKey.replace(/-/g, '/')}`;
                    const fresh = await inspectUrlIndexStatus(
                        `${siteOrigin}${path}`,
                        siteUrl,
                        pageKey,
                        token,
                        requestId
                    );

                    if (fresh) {
                        // Upsert to cache
                        await db
                            .insert(pageIndexStatus)
                            .values({
                                pageKey: fresh.pageKey,
                                locale: 'pl',
                                url: fresh.url,
                                indexStatus: fresh.indexStatus,
                                coverageState: fresh.coverageState,
                                lastCrawl: fresh.lastCrawl ? new Date(fresh.lastCrawl) : null,
                                sitemapSubmitted: fresh.sitemapSubmitted ? 1 : 0,
                                robotsTxtState: fresh.robotsTxtState,
                                googlebotBlocked: fresh.googlebotBlocked ? 1 : 0,
                                pageFetchState: fresh.pageFetchState,
                                crawledAs: fresh.crawledAs,
                                userDeclaredCanonical: fresh.userDeclaredCanonical,
                                googleSelectedCanonical: fresh.googleSelectedCanonical,
                                mobileUsability: fresh.mobileUsability,
                                richResults: fresh.richResults,
                                enhancements: fresh.enhancements,
                                gscLastUpdated: fresh.gscLastUpdated ? new Date(fresh.gscLastUpdated) : null,
                                syncedAt: new Date(),
                            })
                            .onConflictDoUpdate({
                                target: [pageIndexStatus.pageKey, pageIndexStatus.locale],
                                set: {
                                    url: fresh.url,
                                    indexStatus: fresh.indexStatus,
                                    coverageState: fresh.coverageState,
                                    lastCrawl: fresh.lastCrawl ? new Date(fresh.lastCrawl) : null,
                                    sitemapSubmitted: fresh.sitemapSubmitted ? 1 : 0,
                                    robotsTxtState: fresh.robotsTxtState,
                                    googlebotBlocked: fresh.googlebotBlocked ? 1 : 0,
                                    pageFetchState: fresh.pageFetchState,
                                    crawledAs: fresh.crawledAs,
                                    userDeclaredCanonical: fresh.userDeclaredCanonical,
                                    googleSelectedCanonical: fresh.googleSelectedCanonical,
                                    mobileUsability: fresh.mobileUsability,
                                    richResults: fresh.richResults,
                                    enhancements: fresh.enhancements,
                                    gscLastUpdated: fresh.gscLastUpdated ? new Date(fresh.gscLastUpdated) : null,
                                    syncedAt: new Date(),
                                    updatedAt: new Date(),
                                },
                            });

                        return success({
                            row: fresh,
                            source: 'gsc',
                            configured: true,
                        });
                    }
                }
            }

            return success({
                row: cached,
                source: cached ? 'cache' : 'none',
                configured: isGscConfigured(),
            });
        }

        // Return all pages index status
        const gscResult = await queryGscIndexStatus(requestId);
        const configured = isGscConfigured();

        // Get cached data as fallback
        const cached = await db.query.pageIndexStatus.findMany();

        // Merge GSC data with cache
        const merged = gscResult?.rows.map((row) => {
            const cacheHit = cached.find((c) => c.pageKey === row.pageKey);
            return {
                ...row,
                syncedAt: cacheHit?.syncedAt ?? gscResult.fetchedAt,
            };
        }) ?? cached.map((c) => ({
            pageKey: c.pageKey,
            url: c.url,
            indexStatus: c.indexStatus as 'submitted' | 'indexed' | 'not_indexed' | 'error' | 'unknown',
            coverageState: c.coverageState,
            lastCrawl: c.lastCrawl?.toISOString() ?? null,
            sitemapSubmitted: c.sitemapSubmitted === 1,
            robotsTxtState: c.robotsTxtState,
            googlebotBlocked: c.googlebotBlocked === 1,
            pageFetchState: c.pageFetchState,
            crawledAs: c.crawledAs,
            userDeclaredCanonical: c.userDeclaredCanonical,
            googleSelectedCanonical: c.googleSelectedCanonical,
            mobileUsability: c.mobileUsability,
            richResults: c.richResults,
            enhancements: c.enhancements,
            gscLastUpdated: c.gscLastUpdated?.toISOString() ?? null,
            syncedAt: c.syncedAt.toISOString(),
        }));

        // Calculate summary stats
        const stats = {
            total: merged.length,
            indexed: merged.filter((r) => r.indexStatus === 'indexed').length,
            submitted: merged.filter((r) => r.indexStatus === 'submitted').length,
            notIndexed: merged.filter((r) => r.indexStatus === 'not_indexed').length,
            error: merged.filter((r) => r.indexStatus === 'error').length,
            unknown: merged.filter((r) => r.indexStatus === 'unknown').length,
        };

        return success({
            rows: merged,
            stats,
            configured,
            fetchedAt: gscResult?.fetchedAt ?? new Date().toISOString(),
        });
    } catch (e) {
        log.error('Failed to fetch index status', { route: ROUTE, error: e });
        return error('Failed to fetch index status', 500);
    }
}

// POST — request indexing for a specific URL
async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const requestId = request.headers.get('x-request-id') ?? undefined;

    try {
        const body = await request.json();
        const { pageKey, url } = body;

        if (!pageKey || !url) {
            return error('Missing pageKey or url', 400);
        }

        if (!isGscConfigured()) {
            return error('Google Search Console not configured', 503);
        }

        const key = loadKey();
        if (!key) {
            return error('Failed to load GSC credentials', 500);
        }

        const siteUrl = process.env.GSC_SITE_URL!.trim();
        const token = await getAccessToken(key, [GSC_SCOPE]);

        const result = await requestIndexing(url, siteUrl, token, requestId);

        if (result.success) {
            // Update cache to mark as requested
            await db
                .insert(pageIndexStatus)
                .values({
                    pageKey,
                    locale: 'pl',
                    url,
                    indexStatus: 'submitted',
                    syncedAt: new Date(),
                })
                .onConflictDoUpdate({
                    target: [pageIndexStatus.pageKey, pageIndexStatus.locale],
                    set: {
                        indexStatus: 'submitted',
                        syncedAt: new Date(),
                        updatedAt: new Date(),
                    },
                });
        }

        return success({
            pageKey,
            url,
            requested: result.success,
            message: result.message,
        });
    } catch (e) {
        log.error('Failed to request indexing', { route: ROUTE, error: e });
        return error('Failed to request indexing', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
