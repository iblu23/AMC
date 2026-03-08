import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import {
    ContactMessagesDomainError,
    changeClientMessageStatus,
    removeClientMessage,
} from '@/server/services/contactMessagesService';
import { updateContactMessageSchema } from '@/server/validators/contactMessages';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parseId(rawId: string) {
    const parsed = Number.parseInt(rawId, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export const PATCH = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
        const auth = await requireAdminRole(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const { id } = await params;
        const messageId = parseId(id);
        if (!messageId) {
            return NextResponse.json(
                { success: false, error: 'Invalid message id', code: 'invalid_id' },
                { status: 400 }
            );
        }

        const parsed = updateContactMessageSchema.safeParse(await request.json());
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: 'Invalid message update payload', code: 'invalid_input' },
                { status: 400 }
            );
        }

        try {
            const data = await changeClientMessageStatus(messageId, parsed.data.status);
            return NextResponse.json({ success: true, data });
        } catch (error) {
            if (error instanceof ContactMessagesDomainError) {
                return NextResponse.json(
                    { success: false, error: error.message, code: error.code },
                    { status: error.statusCode }
                );
            }

            throw error;
        }
    },
    { route: '/api/dashboard/client-messages/[id]' }
);

export const DELETE = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
        const auth = await requireAdminRole(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const { id } = await params;
        const messageId = parseId(id);
        if (!messageId) {
            return NextResponse.json(
                { success: false, error: 'Invalid message id', code: 'invalid_id' },
                { status: 400 }
            );
        }

        try {
            await removeClientMessage(messageId);
            return NextResponse.json({ success: true });
        } catch (error) {
            if (error instanceof ContactMessagesDomainError) {
                return NextResponse.json(
                    { success: false, error: error.message, code: error.code },
                    { status: error.statusCode }
                );
            }

            throw error;
        }
    },
    { route: '/api/dashboard/client-messages/[id]' }
);

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
