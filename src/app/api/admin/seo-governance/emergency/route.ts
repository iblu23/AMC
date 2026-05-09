/**
 * POST /api/admin/seo-governance/emergency
 *
 * Emergency controls for index governance
 * Admin only. Requires approval for activation.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    createEmergencyControl,
    activateEmergencyControl,
    cancelEmergencyControl,
} from '@/server/services/seoGovernanceEngine';
import type { EmergencyControl } from '@/lib/seoIndexGovernance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-governance/emergency';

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

    const payload = body as Partial<{
        action: 'create' | 'approve' | 'cancel';
        controlId?: string;
        control?: Partial<EmergencyControl>;
        reason?: string;
    }>;

    if (!payload.action) {
        return error('Action required: create, approve, or cancel', 400);
    }

    try {
        switch (payload.action) {
            case 'create': {
                if (!payload.control) {
                    return error('Control data required', 400);
                }
                const control = await createEmergencyControl(
                    payload.control as Omit<EmergencyControl, 'id' | 'status' | 'createdAt'>,
                    auth.user.id
                );
                log.warn('Emergency control created', {
                    requestId,
                    controlId: control.id,
                    actorId: auth.user.id,
                });
                return success({ control, message: 'Emergency control created. Requires approval to activate.' });
            }

            case 'approve':
                if (!payload.controlId) {
                    return error('Control ID required', 400);
                }
                await activateEmergencyControl(payload.controlId, auth.user.id);
                return success({ message: 'Emergency control activated' });

            case 'cancel':
                if (!payload.controlId) {
                    return error('Control ID required', 400);
                }
                await cancelEmergencyControl(
                    payload.controlId,
                    auth.user.id,
                    payload.reason || 'Cancelled by admin'
                );
                return success({ message: 'Emergency control cancelled' });

            default:
                return error('Invalid action', 400);
        }
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Emergency control action failed', {
            requestId,
            action: payload.action,
            error: errorMessage,
        });
        return error('Action failed', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
