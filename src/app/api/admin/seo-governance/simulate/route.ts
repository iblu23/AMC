/**
 * POST /api/admin/seo-governance/simulate
 *
 * Run simulation / dry-run of governance rules
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { runSimulation } from '@/server/services/seoGovernanceEngine';
import type { SimulationRequest } from '@/lib/seoIndexGovernance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-governance/simulate';

async function POSTHandler(request: NextRequest) {
    const requestId = crypto.randomUUID();
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return error('Invalid JSON body', 400);
    }

    const payload = body as Partial<SimulationRequest>;

    if (!payload.urls || payload.urls.length === 0) {
        return error('URLs array required', 400);
    }

    try {
        const simulation = await runSimulation(
            {
                urls: payload.urls,
                sampleSize: payload.sampleSize,
                randomSample: payload.randomSample,
                includeCurrentState: payload.includeCurrentState ?? true,
                rules: payload.rules || [],
            },
            auth.user.id
        );

        log.info('Governance simulation completed', {
            requestId,
            simId: simulation.id,
            totalUrls: simulation.totalUrls,
        });

        return success({ simulation });
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Simulation failed', {
            requestId,
            error: errorMessage,
        });
        return error('Simulation failed', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
