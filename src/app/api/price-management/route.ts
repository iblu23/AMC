import { NextRequest, NextResponse } from 'next/server';
import { requirePriceManage } from './auth';
import { priceEntryFiltersSchema } from '@/domains/price-management/validation';
import {
    listPriceEntries,
    getPriceManagerStats,
    listPriceCategories,
} from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const url = new URL(request.url);
        const action = url.searchParams.get('action');

        if (action === 'stats') {
            const stats = await getPriceManagerStats();
            return NextResponse.json({ success: true, data: stats });
        }

        if (action === 'categories') {
            const categories = await listPriceCategories();
            return NextResponse.json({ success: true, data: categories });
        }

        // Default: list price entries with filters
        const rawFilters: Record<string, string> = {};
        for (const [key, value] of url.searchParams.entries()) {
            if (key !== 'action') rawFilters[key] = value;
        }

        const filters = priceEntryFiltersSchema.parse(rawFilters);
        const result = await listPriceEntries(filters);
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
        const message = error instanceof Error ? error.message : 'Failed to fetch price data';
        return NextResponse.json({ success: false, error: message }, { status: 400 });
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
