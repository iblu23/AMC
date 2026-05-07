/**
 * POST /api/admin/sitemap-intelligence/regenerate
 *
 * Trigger sitemap regeneration
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { createRegenerationJob, startRegenerationJob } from '@/server/services/sitemapIntelligenceService';
import type { RegenerationJob } from '@/lib/sitemapIntelligence';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/sitemap-intelligence/regenerate';

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return error('Invalid JSON body', 400);
    }

    const payload = body as {
        type: RegenerationJob['type'];
        scope?: RegenerationJob['scope'];
        options?: Partial<RegenerationJob['options']>;
        startImmediately?: boolean;
    };

    if (!payload.type) {
        return error('Type required (full, partial, or incremental)', 400);
    }

    try {
        const job = await createRegenerationJob(
            payload.type,
            payload.scope || {},
            payload.options || {},
            auth.user.id
        );

        if (payload.startImmediately) {
            await startRegenerationJob(job.id);
        }

        return success({
            job,
            message: `Regeneration job created (${payload.startImmediately ? 'started' : 'queued'})`,
        });
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        return error(errorMessage, 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
