/**
 * Redirect audit and loop detection utilities.
 * Analyzes site redirects for chains and circular references.
 */

// import { query } from '@/db/drizzle'; // TODO: re-enable when redirect rules are stored in DB

export type RedirectStatus = 301 | 302 | 307 | 308;

export interface RedirectRecord {
    fromPath: string;
    toPath: string;
    status: RedirectStatus;
    reason?: string;
    createdAt?: Date;
}

export interface RedirectChain {
    path: string;
    chain: Array<{
        source: string;
        target: string;
        status: RedirectStatus;
    }>;
    isLoop: boolean;
    length: number;
}

export interface RedirectAuditResult {
    totalRedirects: number;
    byStatus: Record<RedirectStatus, number>;
    chains: RedirectChain[];
    loops: RedirectChain[];
    orphans: string[];
    summary: {
        chainCount: number;
        loopCount: number;
        avgChainLength: number;
    };
}

/**
 * Simulates a redirect chain starting from a given path.
 * Follows redirects up to maxDepth to prevent infinite loops during audit.
 */
export async function traceRedirectChain(
    startPath: string,
    maxDepth: number = 10,
    visited: Set<string> = new Set()
): Promise<RedirectChain> {
    const chain: RedirectChain['chain'] = [];
    const currentPath = startPath;
    let isLoop = false;

    for (let i = 0; i < maxDepth; i++) {
        if (visited.has(currentPath)) {
            // Found a loop
            isLoop = true;
            break;
        }

        visited.add(currentPath);

        // Mock: In production, this would query redirect rules from database
        // For now, return empty chain (database structure for redirects TBD)
        const redirectRule: RedirectRecord | null = null; // await getRedirectRule(currentPath);

        if (!redirectRule) {
            break; // No further redirect
        }

        // Code below is unreachable in stub implementation
        // chain.push({
        //     source: currentPath,
        //     target: redirectRule.toPath,
        //     status: redirectRule.status,
        // });
        // currentPath = redirectRule.toPath;
    }

    return {
        path: startPath,
        chain,
        isLoop,
        length: chain.length,
    };
}

/**
 * Validates HTTP status codes for redirects.
 * Returns warnings for suspicious patterns (like 404→200 chains).
 */
export function validateRedirectStatus(from: RedirectStatus, to: RedirectStatus): string[] {
    const warnings: string[] = [];

    // 3xx → 4xx is suspicious
    if (from >= 300 && from < 400 && to >= 400 && to < 500) {
        warnings.push(`Redirect ${from} points to ${to} (likely dead end)`);
    }

    // 301 used for temporary redirects (should be 302)
    // Note: 301 is permanent, 302 is temporary
    if (from === 301) {
        warnings.push('301 is permanent; use 302 for temporary redirects');
    }

    return warnings;
}

/**
 * Generates a mock redirect audit result for demonstration.
 * In production, this would analyze the redirect rules stored in database.
 */
export async function buildRedirectAuditReport(): Promise<RedirectAuditResult> {
    // Mock data for demonstration
    const mockRedirects: RedirectRecord[] = [
        { fromPath: '/old-facelifts', toPath: '/procedures/facelift', status: 301 },
        { fromPath: '/old-location', toPath: '/locations/szczecin', status: 301 },
        { fromPath: '/blog/old-post', toPath: '/procedures/rhinoplasty', status: 302 },
        { fromPath: '/special-offer', toPath: '/pricing', status: 302 },
        { fromPath: '/mirror', toPath: '/mirror-self', status: 301 }, // Loop
        { fromPath: '/mirror-self', toPath: '/mirror', status: 301 }, // Loop
    ];

    const chains: RedirectChain[] = [];
    const loops: RedirectChain[] = [];
    const visited = new Set<string>();

    for (const redirect of mockRedirects) {
        if (!visited.has(redirect.fromPath)) {
            const chain = await traceRedirectChain(redirect.fromPath, 10, visited);
            if (chain.isLoop) {
                loops.push(chain);
            } else if (chain.length > 0) {
                chains.push(chain);
            }
        }
    }

    const byStatus: Record<RedirectStatus, number> = {
        301: 0,
        302: 0,
        307: 0,
        308: 0,
    };

    for (const redirect of mockRedirects) {
        byStatus[redirect.status]++;
    }

    const validChains = chains.filter((c) => !c.isLoop);
    const avgChainLength =
        validChains.length > 0
            ? validChains.reduce((sum, c) => sum + c.length, 0) / validChains.length
            : 0;

    return {
        totalRedirects: mockRedirects.length,
        byStatus,
        chains: validChains,
        loops,
        orphans: [], // Would need to detect unused redirects
        summary: {
            chainCount: validChains.length,
            loopCount: loops.length,
            avgChainLength: Math.round(avgChainLength * 10) / 10,
        },
    };
}
