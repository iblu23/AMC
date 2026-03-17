import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { requirePriceManage } from './auth';
import {
    priceCreateRequestSchema,
    priceEntryFiltersSchema,
} from '@/domains/price-management/validation';
import {
    PriceManagementError,
    listPriceEntries,
    getPriceManagerStats,
    listPriceCategories,
    listPriceDropdownOptions,
    createPriceEntry,
} from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { invalidateProceduresContent } from '@/lib/cache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function toErrorResponse(error: unknown, fallbackMessage: string) {
    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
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

        if (action === 'dropdown-options') {
            const options = await listPriceDropdownOptions();
            return NextResponse.json({ success: true, data: options });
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
        return toErrorResponse(error, 'Failed to fetch price data');
    }
}

export async function POST(request: NextRequest) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();
        const validated = priceCreateRequestSchema.parse(body);
        const ipAddress =
            request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;

        const result = await createPriceEntry(validated, auth.user, ipAddress);
        invalidateProceduresContent();
        return NextResponse.json({ success: true, data: result }, { status: 201 });
    } catch (error) {
        return toErrorResponse(error, 'Failed to create price entry');
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
