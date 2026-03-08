import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import { countUnreadClientMessages } from '@/server/services/contactMessagesService';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdminRole(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const count = await countUnreadClientMessages();
        return NextResponse.json({ success: true, data: { count } });
    },
    { route: '/api/dashboard/client-messages/unread-count' }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
