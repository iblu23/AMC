import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import { listClientMessages } from '@/server/services/contactMessagesService';
import { listContactMessagesQuerySchema } from '@/server/validators/contactMessages';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function toCsvValue(value: string | number | null) {
    if (value === null || value === undefined) {
        return '';
    }

    let text = String(value);
    if (/^[=+\-@]/.test(text)) {
        text = `'${text}`;
    }

    if (text.includes(',') || text.includes('"') || text.includes('\n')) {
        return `"${text.replace(/"/g, '""')}"`;
    }

    return text;
}

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdminRole(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const parsed = listContactMessagesQuerySchema.safeParse({
            page: 1,
            limit: 1000,
            search: request.nextUrl.searchParams.get('search') ?? undefined,
            status: request.nextUrl.searchParams.get('status') ?? undefined,
            from: request.nextUrl.searchParams.get('from') ?? undefined,
            to: request.nextUrl.searchParams.get('to') ?? undefined,
            sortBy: request.nextUrl.searchParams.get('sortBy') ?? 'createdAt',
            sortOrder: request.nextUrl.searchParams.get('sortOrder') ?? 'desc',
        });

        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: 'Invalid export query', code: 'invalid_query' },
                { status: 400 }
            );
        }

        const result = await listClientMessages(parsed.data);
        const lines = [
            'id,name,email,subject,message,status,createdAt,readAt,archivedAt',
            ...result.items.map((item) =>
                [
                    item.id,
                    item.name,
                    item.email,
                    item.subject,
                    item.message,
                    item.status,
                    item.createdAt,
                    item.readAt,
                    item.archivedAt,
                ]
                    .map((value) => toCsvValue(value as string | number | null))
                    .join(',')
            ),
        ];

        return new NextResponse(lines.join('\n'), {
            status: 200,
            headers: {
                'Content-Type': 'text/csv; charset=utf-8',
                'Content-Disposition': 'attachment; filename="client-messages.csv"',
            },
        });
    },
    { route: '/api/dashboard/client-messages/export' }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
