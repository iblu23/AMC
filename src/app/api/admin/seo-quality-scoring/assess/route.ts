/**
 * POST /api/admin/seo-quality-scoring/assess
 *
 * Trigger quality assessment for URLs or batches
 * Admin only. Queues jobs for async processing.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    createScoringJob,
    createScoringBatch,
    populateBatchFromFilters,
    startBatch,
} from '@/server/services/seoScoringJobQueue';
import type {
    TriggerScoringRequest,
    TriggerScoringResponse,
} from '@/lib/seoQualityScoring';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-quality-scoring/assess';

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

    const payload = body as Partial<TriggerScoringRequest>;

    log.info('Quality scoring assessment triggered', {
        requestId,
        route: ROUTE,
        actorId: auth.user.id,
        hasUrls: Array.isArray(payload.urls) && payload.urls.length > 0,
        hasBatch: !!payload.batch,
    });

    try {
        // Single URL mode
        if (payload.urls && payload.urls.length > 0) {
            const priority = payload.priority || 5;
            let queued = 0;

            for (const url of payload.urls) {
                // Parse URL to get slugs
                const parsed = parseUrl(url);
                if (parsed) {
                    await createScoringJob(
                        url,
                        parsed.procedureSlug,
                        parsed.locationSlug,
                        parsed.locale,
                        priority
                    );
                    queued++;
                }
            }

            const response: TriggerScoringResponse = {
                queuedUrls: queued,
                estimatedCompletionTime: new Date(Date.now() + queued * 2000).toISOString(),
            };

            return success(response);
        }

        // Batch mode with filters
        if (payload.batch) {
            const batch = await createScoringBatch(
                `Batch-${new Date().toISOString()}`,
                undefined,
                payload.batch,
                auth.user.id
            );

            const jobCount = await populateBatchFromFilters(batch.id, payload.batch);
            await startBatch(batch.id);

            const response: TriggerScoringResponse = {
                batchId: batch.id,
                queuedUrls: jobCount,
                estimatedCompletionTime: new Date(Date.now() + jobCount * 1000).toISOString(),
            };

            return success(response);
        }

        return error('Either urls or batch filters required', 400);
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Quality scoring trigger failed', {
            requestId,
            route: ROUTE,
            error: errorMessage,
        });
        return error('Failed to trigger quality scoring', 500);
    }
}

function parseUrl(url: string): { procedureSlug: string; locationSlug: string; locale: string } | null {
    const match = url.match(/\/([a-z]{2})?\/?zabiegi\/([^/]+)\/([^/]+)/);
    if (!match) return null;

    return {
        locale: match[1] || 'pl',
        procedureSlug: match[2],
        locationSlug: match[3],
    };
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
