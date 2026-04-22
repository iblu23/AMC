/**
 * Admin Redirects Stats API — GET
 *
 * Provides statistics about redirects including:
 * - Total redirects
 * - Active/inactive counts
 * - Total hits
 * - Never used count
 * - Breakdown by type
 * - Redirect chains detection
 * - Redirect loops detection
 */

import { NextRequest, NextResponse } from 'next/server';
import {
    getRedirectStats,
    detectRedirectChains,
    detectRedirectLoops,
} from '@/server/repositories/redirects.repository';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { withErrorHandling } from '@/lib/withErrorHandling';

/**
 * GET /api/admin/redirects/stats
 */
const GETHandler = withErrorHandling(async (request: NextRequest) => {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const [stats, chains, loops] = await Promise.all([
        getRedirectStats(),
        detectRedirectChains(),
        detectRedirectLoops(),
    ]);

    return success({
        stats,
        issues: {
            chains: chains.map((chain) => ({
                description: `${chain.sourceRedirect.sourcePath} → ${chain.sourceRedirect.destinationPath} → ${chain.destinationRedirect.destinationPath}`,
                redirect: chain.sourceRedirect,
            })),
            loops: loops.map((loop) =>
                loop.map((r) => ({
                    source: r.sourcePath,
                    destination: r.destinationPath,
                    id: r.id,
                }))
            ),
        },
        recommendations: generateRecommendations(stats, chains, loops),
    });
}, { route: 'redirects-stats' });

export { GETHandler as GET };

function generateRecommendations(
    stats: Awaited<ReturnType<typeof getRedirectStats>>,
    chains: Awaited<ReturnType<typeof detectRedirectChains>>,
    loops: Awaited<ReturnType<typeof detectRedirectLoops>>
): string[] {
    const recommendations: string[] = [];

    if (stats.neverUsed > 0) {
        const percentage = Math.round((stats.neverUsed / stats.total) * 100);
        recommendations.push(
            `${stats.neverUsed} redirects (${percentage}%) have never been used. Consider reviewing and removing unused redirects.`
        );
    }

    if (chains.length > 0) {
        recommendations.push(
            `${chains.length} redirect chain${chains.length > 1 ? 's' : ''} detected. ` +
                `Chains cause extra HTTP requests and slower page loads. Consider flattening chains directly to the final destination.`
        );
    }

    if (loops.length > 0) {
        recommendations.push(
            `URGENT: ${loops.length} redirect loop${loops.length > 1 ? 's' : ''} detected. ` +
                `Loops will cause infinite redirects and broken pages. Fix immediately.`
        );
    }

    if (stats.inactive > stats.total * 0.2) {
        recommendations.push(
            `${stats.inactive} redirects are inactive. Consider cleaning up old redirects or reactivating if still needed.`
        );
    }

    if (stats.totalHits > 10000) {
        recommendations.push(
            `High traffic volume (${stats.totalHits.toLocaleString()} hits). ` +
                `Consider caching frequently hit redirects at the edge for better performance.`
        );
    }

    return recommendations;
}
