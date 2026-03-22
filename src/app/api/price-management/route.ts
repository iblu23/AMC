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
    managedListCategories,
    managedCreateCategory,
    managedUpdateCategory,
    managedDeleteCategory,
    managedReorderCategories,
    managedListProcedureNames,
    managedCreateProcedureName,
    managedUpdateProcedureName,
    managedDeleteProcedureName,
    managedListAdditionalCostLabels,
    managedCreateAdditionalCostLabel,
    managedUpdateAdditionalCostLabel,
    managedDeleteAdditionalCostLabel,
} from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { invalidateProceduresContent } from '@/lib/cache';
import { withErrorHandling } from '@/lib/withErrorHandling';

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

async function GETHandler(request: NextRequest) {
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

        if (action === 'manage-categories') {
            const categories = await managedListCategories();
            return NextResponse.json({ success: true, data: categories });
        }

        if (action === 'manage-procedure-names') {
            const names = await managedListProcedureNames();
            return NextResponse.json({ success: true, data: names });
        }

        if (action === 'manage-additional-cost-labels') {
            const labels = await managedListAdditionalCostLabels();
            return NextResponse.json({ success: true, data: labels });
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

export const GET = withErrorHandling(GETHandler, { route: '/api/price-management' });

async function POSTHandler(request: NextRequest) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();
        const action = body?.action as string | undefined;

        if (action === 'create-category') {
            const name = typeof body.name === 'string' ? body.name : '';
            const result = await managedCreateCategory(name);
            return NextResponse.json({ success: true, data: result }, { status: 201 });
        }

        if (action === 'update-category') {
            const id = typeof body.id === 'number' ? body.id : 0;
            const name = typeof body.name === 'string' ? body.name : '';
            const result = await managedUpdateCategory(id, name);
            return NextResponse.json({ success: true, data: result });
        }

        if (action === 'delete-category') {
            const id = typeof body.id === 'number' ? body.id : 0;
            await managedDeleteCategory(id);
            return NextResponse.json({ success: true });
        }

        if (action === 'reorder-categories') {
            const ids = Array.isArray(body.ids)
                ? body.ids.filter((value: unknown): value is number => typeof value === 'number')
                : [];
            const result = await managedReorderCategories(ids);
            return NextResponse.json({ success: true, data: result });
        }

        if (action === 'create-procedure-name') {
            const name = typeof body.name === 'string' ? body.name : '';
            const procedureId = typeof body.procedure_id === 'number' ? body.procedure_id : null;
            const result = await managedCreateProcedureName(name, procedureId);
            return NextResponse.json({ success: true, data: result }, { status: 201 });
        }

        if (action === 'update-procedure-name') {
            const id = typeof body.id === 'number' ? body.id : 0;
            const name = typeof body.name === 'string' ? body.name : '';
            const result = await managedUpdateProcedureName(id, name);
            return NextResponse.json({ success: true, data: result });
        }

        if (action === 'delete-procedure-name') {
            const id = typeof body.id === 'number' ? body.id : 0;
            await managedDeleteProcedureName(id);
            return NextResponse.json({ success: true });
        }

        if (action === 'create-additional-cost-label') {
            const name = typeof body.name === 'string' ? body.name : '';
            const result = await managedCreateAdditionalCostLabel(name);
            return NextResponse.json({ success: true, data: result }, { status: 201 });
        }

        if (action === 'update-additional-cost-label') {
            const id = typeof body.id === 'number' ? body.id : 0;
            const name = typeof body.name === 'string' ? body.name : '';
            const result = await managedUpdateAdditionalCostLabel(id, name);
            return NextResponse.json({ success: true, data: result });
        }

        if (action === 'delete-additional-cost-label') {
            const id = typeof body.id === 'number' ? body.id : 0;
            await managedDeleteAdditionalCostLabel(id);
            return NextResponse.json({ success: true });
        }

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

export const POST = withErrorHandling(POSTHandler, { route: '/api/price-management' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
