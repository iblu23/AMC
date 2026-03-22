import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { requirePriceManage } from '../auth';
import { priceAuditFiltersSchema } from '@/domains/price-management/validation';
import { PriceManagementError, listPriceAuditLog } from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function toErrorResponse(error: unknown, fallbackMessage: string) {
    if (error instanceof ZodError) {
        return NextResponse.json(
            { success: false, error: 'Invalid query parameters' },
            { status: 400 }
        );
    }

    if (error instanceof PriceManagementError) {
        return NextResponse.json(
            { success: false, error: error.message },
            { status: error.statusCode }
        );
    }

    const message = error instanceof Error ? error.message : fallbackMessage;
    return NextResponse.json({ success: false, error: message }, { status: 500 });
}

async function GETHandler(request: NextRequest) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const url = new URL(request.url);
        const rawFilters: Record<string, string> = {};
        for (const [key, value] of url.searchParams.entries()) {
            const normalizedValue = value.trim();
            if (normalizedValue.length > 0) {
                rawFilters[key] = normalizedValue;
            }
        }

        const filters = priceAuditFiltersSchema.parse(rawFilters);
        const result = await listPriceAuditLog(filters);
        return NextResponse.json({
            success: true,
            data: result.data,
            pagination: {
                page: result.page,
                limit: result.limit,
                total: result.total,
                totalPages: result.totalPages,
            },
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: result.totalPages,
        });
    } catch (error) {
        return toErrorResponse(error, 'Failed to fetch audit log');
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/price-management/audit' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
