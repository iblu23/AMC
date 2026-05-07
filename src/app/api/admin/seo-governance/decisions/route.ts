/**
 * GET /api/admin/seo-governance/decisions
 * POST /api/admin/seo-governance/decisions
 *
 * List and compute governance decisions
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    computeGovernanceDecision,
    storeGovernanceDecision,
    batchApplyGovernance,
} from '@/server/services/seoGovernanceEngine';
import type { GovernanceDecision, BatchGovernanceRequest } from '@/lib/seoIndexGovernance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-governance/decisions';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const url = searchParams.get('url');

    if (!url) {
        return error('URL parameter required', 400);
    }

    try {
        const decision = await computeGovernanceDecision(url);
        return success({ decision });
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Failed to compute decision', {
            url,
            error: errorMessage,
        });
        return error('Failed to compute decision', 500);
    }
}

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

    const payload = body as Partial<BatchGovernanceRequest> & { dryRun?: boolean };

    if (!payload.urls && !payload.filters) {
        return error('Either urls or filters required', 400);
    }

    try {
        const result = await batchApplyGovernance(
            payload as BatchGovernanceRequest,
            auth.user.id,
            payload.dryRun ?? false
        );

        log.info('Governance batch applied', {
            requestId,
            processed: result.processed,
            changed: result.changed,
            dryRun: payload.dryRun ?? false,
        });

        return success({
            result,
            dryRun: payload.dryRun ?? false,
        });
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Failed to apply governance', {
            requestId,
            error: errorMessage,
        });
        return error('Failed to apply governance', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
