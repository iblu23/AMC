import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { log } from '@/lib/logger';
import {
    approveGeneration,
    rejectGeneration,
    requestMedicalReview,
    completeMedicalReview,
    getPendingApprovals,
} from '@/server/ai/governance/aiGovernance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const url = request.nextUrl;
        const status = url.searchParams.get('status') ?? undefined;
        const limit = parseInt(url.searchParams.get('limit') ?? '20');

        const pending = await getPendingApprovals({ status, limit });
        return NextResponse.json({ success: true, data: pending });
    } catch (error) {
        log.error('AI governance approvals error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to fetch approvals' }, { status: 500 });
    }
}

const approvalSchema = z.object({
    generation_id: z.number().positive(),
    notes: z.string().optional(),
});

const medicalReviewSchema = z.object({
    generation_id: z.number().positive(),
    medical_reviewer_id: z.number().positive(),
    credentials: z.string().min(1),
});

const medicalCompleteSchema = z.object({
    generation_id: z.number().positive(),
    approved: z.boolean(),
    notes: z.string().optional(),
});

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const adminId = auth.user?.id ?? 0;

    try {
        const body = await request.json();
        const action = body.action;

        if (action === 'approve') {
            const parsed = approvalSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/ai-governance/approvals',
                    message: 'Invalid approval request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }
            const success = await approveGeneration(parsed.data.generation_id, adminId, parsed.data.notes);
            return NextResponse.json({ success, data: { approved: success } });
        }

        if (action === 'reject') {
            const parsed = approvalSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/ai-governance/approvals',
                    message: 'Invalid rejection request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }
            if (!parsed.data.notes) {
                return NextResponse.json({ success: false, error: 'Rejection requires notes' }, { status: 400 });
            }
            const success = await rejectGeneration(parsed.data.generation_id, adminId, parsed.data.notes);
            return NextResponse.json({ success, data: { rejected: success } });
        }

        if (action === 'request_medical_review') {
            const parsed = medicalReviewSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/ai-governance/approvals',
                    message: 'Invalid medical review request',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }
            const success = await requestMedicalReview(
                parsed.data.generation_id,
                parsed.data.medical_reviewer_id,
                parsed.data.credentials
            );
            return NextResponse.json({ success, data: { requested: success } });
        }

        if (action === 'complete_medical_review') {
            const parsed = medicalCompleteSchema.safeParse(body);
            if (!parsed.success) {
                return validationErrorResponse({
                    route: '/api/ai-governance/approvals',
                    message: 'Invalid medical review completion',
                    issues: zodIssues(parsed.error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }
            const success = await completeMedicalReview(
                parsed.data.generation_id,
                adminId,
                parsed.data.approved,
                parsed.data.notes
            );
            return NextResponse.json({ success, data: { completed: success } });
        }

        return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
    } catch (error) {
        log.error('AI governance approval action error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to process approval action' }, { status: 500 });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/ai-governance/approvals' });
export const POST = withErrorHandling(POSTHandler, { route: '/api/ai-governance/approvals' });
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
