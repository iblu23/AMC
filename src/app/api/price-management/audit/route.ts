import { NextRequest, NextResponse } from 'next/server';
import { requirePriceManage } from '../auth';
import { priceAuditFiltersSchema } from '@/domains/price-management/validation';
import { listPriceAuditLog } from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const url = new URL(request.url);
        const rawFilters: Record<string, string> = {};
        for (const [key, value] of url.searchParams.entries()) {
            rawFilters[key] = value;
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
        const message = error instanceof Error ? error.message : 'Failed to fetch audit log';
        return NextResponse.json({ success: false, error: message }, { status: 400 });
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
