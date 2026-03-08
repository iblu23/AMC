import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '../../../../../lib/withErrorHandling';
import {
    ContactMessagesDomainError,
    listClientMessages,
} from '@/server/services/contactMessagesService';
import { listContactMessagesQuerySchema } from '@/server/validators/contactMessages';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdminRole(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const parsed = listContactMessagesQuerySchema.safeParse({
            page: request.nextUrl.searchParams.get('page') ?? undefined,
            limit: request.nextUrl.searchParams.get('limit') ?? undefined,
            search: request.nextUrl.searchParams.get('search') ?? undefined,
            status: request.nextUrl.searchParams.get('status') ?? undefined,
            from: request.nextUrl.searchParams.get('from') ?? undefined,
            to: request.nextUrl.searchParams.get('to') ?? undefined,
            sortBy: request.nextUrl.searchParams.get('sortBy') ?? undefined,
            sortOrder: request.nextUrl.searchParams.get('sortOrder') ?? undefined,
        });

        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: 'Invalid client message query', code: 'invalid_query' },
                { status: 400 }
            );
        }

        try {
            const data = await listClientMessages(parsed.data);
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
    { route: '/api/dashboard/client-messages' }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
