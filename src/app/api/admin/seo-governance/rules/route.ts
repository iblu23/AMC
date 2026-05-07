/**
 * GET /api/admin/seo-governance/rules
 * POST /api/admin/seo-governance/rules
 *
 * List and create governance rules
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { query } from '@/db/drizzle';
import { invalidateRuleCache } from '@/server/services/seoGovernanceEngine';
import type { GovernanceRule, CreateRuleRequest } from '@/lib/seoIndexGovernance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-governance/rules';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const includeDisabled = searchParams.get('includeDisabled') === 'true';

    const { rows } = await query<GovernanceRule>(`
        SELECT * FROM seo_governance_rules
        WHERE deleted_at IS NULL
        ${includeDisabled ? '' : 'AND enabled = true'}
        ORDER BY priority DESC, created_at ASC
    `);

    return success({ rules: rows });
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

    const payload = body as Partial<CreateRuleRequest>;

    // Validate required fields
    if (!payload.name || !payload.conditions || !payload.actions) {
        return error('Missing required fields: name, conditions, actions', 400);
    }

    try {
        const { rows } = await query<GovernanceRule>(`
            INSERT INTO seo_governance_rules (
                name, description, enabled, priority,
                conditions, actions, scope, schedule,
                created_by, tags
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING *
        `, [
            payload.name,
            payload.description || '',
            payload.enabled ?? true,
            payload.priority ?? 50,
            JSON.stringify(payload.conditions),
            JSON.stringify(payload.actions),
            JSON.stringify(payload.scope || {}),
            payload.schedule ? JSON.stringify(payload.schedule) : null,
            auth.user.id,
            [],
        ]);

        invalidateRuleCache();

        log.info('Governance rule created', {
            requestId,
            ruleId: rows[0].id,
            actorId: auth.user.id,
        });

        return success({ rule: rows[0] });
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Failed to create rule', {
            requestId,
            error: errorMessage,
        });
        return error('Failed to create rule', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
