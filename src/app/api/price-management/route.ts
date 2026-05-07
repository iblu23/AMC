import { NextRequest, NextResponse } from 'next/server';
import { ZodError, z } from 'zod';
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
    managedReorderCategoryEntries,
    managedListProcedureNames,
    managedCreateProcedureName,
    managedUpdateProcedureName,
    managedDeleteProcedureName,
    managedListAdditionalCostLabels,
    managedCreateAdditionalCostLabel,
    managedUpdateAdditionalCostLabel,
    managedListSubcategories,
    managedCreateSubcategory,
    managedUpdateSubcategory,
    managedDeleteSubcategory,
    managedReorderSubcategories,
} from '@/server/services/priceManagementService';
import { normalizeManagedTaxonomyLabels } from '@/lib/pricing/taxonomyTranslation';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { invalidateProceduresContent } from '@/lib/cache';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const managedNameSchema = z.object({
    name: z.string().trim().min(1).max(160),
});

const managedIdSchema = z.object({
    id: z.number().int().positive(),
});

const managedIdNameSchema = managedIdSchema.extend({
    name: managedNameSchema.shape.name,
});

const managedProcedureNameCreateSchema = managedNameSchema.extend({
    procedure_id: z.number().int().positive().nullable().optional(),
});

const managedReorderSchema = z.object({
    ids: z.array(z.number().int().positive()).min(1).max(500),
});

const managedCategoryEntryReorderSchema = z.object({
    category: z.string().trim().min(1).max(200),
    subcategory: z.string().trim().max(200).nullable().optional(),
    ids: z.array(z.number().int().positive()).min(1).max(500),
});

const managedLocalizedLabelsSchema = z
    .object({
        pl: z.string().trim().max(160).optional().nullable(),
        en: z.string().trim().max(160).optional().nullable(),
        de: z.string().trim().max(160).optional().nullable(),
    })
    .optional()
    .nullable();

const managedSubcategoryCreateSchema = z.object({
    name: z.string().trim().min(1).max(160),
    description: z.string().trim().max(500).optional().nullable(),
    is_visible: z.boolean().optional(),
    localized_labels: managedLocalizedLabelsSchema,
});

const managedSubcategoryUpdateSchema = managedSubcategoryCreateSchema.extend({
    id: z.number().int().positive(),
});

const managedDeleteSubcategorySchema = z.object({
    id: z.number().int().positive(),
    replacement_subcategory_id: z.number().int().positive().nullable().optional(),
});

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

        if (action === 'manage-subcategories') {
            const subcategories = await managedListSubcategories();
            return NextResponse.json({ success: true, data: subcategories });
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
            const { name } = managedNameSchema.parse(body);
            const result = await managedCreateCategory(name);
            return NextResponse.json({ success: true, data: result }, { status: 201 });
        }

        if (action === 'update-category') {
            const { id, name } = managedIdNameSchema.parse(body);
            const result = await managedUpdateCategory(id, name);
            return NextResponse.json({ success: true, data: result });
        }

        if (action === 'delete-category') {
            const { id } = managedIdSchema.parse(body);
            await managedDeleteCategory(id);
            return NextResponse.json({ success: true });
        }

        if (action === 'reorder-categories') {
            const { ids } = managedReorderSchema.parse(body);
            const result = await managedReorderCategories(ids);
            return NextResponse.json({ success: true, data: result });
        }

        if (action === 'reorder-category-entries') {
            const { category, subcategory, ids } = managedCategoryEntryReorderSchema.parse(body);
            await managedReorderCategoryEntries(category, ids, subcategory);
            return NextResponse.json({ success: true });
        }

        if (action === 'reorder-subcategories') {
            const { ids } = managedReorderSchema.parse(body);
            const result = await managedReorderSubcategories(ids);
            return NextResponse.json({ success: true, data: result });
        }

        if (action === 'create-procedure-name') {
            const { name, procedure_id } = managedProcedureNameCreateSchema.parse(body);
            const procedureId = procedure_id ?? null;
            const result = await managedCreateProcedureName(name, procedureId);
            return NextResponse.json({ success: true, data: result }, { status: 201 });
        }

        if (action === 'update-procedure-name') {
            const { id, name } = managedIdNameSchema.parse(body);
            const result = await managedUpdateProcedureName(id, name);
            return NextResponse.json({ success: true, data: result });
        }

        if (action === 'delete-procedure-name') {
            const { id } = managedIdSchema.parse(body);
            const ipAddress =
                request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;
            await managedDeleteProcedureName(id, auth.user, ipAddress);
            return NextResponse.json({ success: true });
        }

        if (action === 'create-additional-cost-label') {
            const { name } = managedNameSchema.parse(body);
            const result = await managedCreateAdditionalCostLabel(name);
            return NextResponse.json({ success: true, data: result }, { status: 201 });
        }

        if (action === 'update-additional-cost-label') {
            const { id, name } = managedIdNameSchema.parse(body);
            const result = await managedUpdateAdditionalCostLabel(id, name);
            return NextResponse.json({ success: true, data: result });
        }

        if (action === 'create-subcategory') {
            const parsed = managedSubcategoryCreateSchema.parse(body);
            const result = await managedCreateSubcategory({
                name: parsed.name,
                description: parsed.description ?? null,
                isVisible: parsed.is_visible ?? true,
                localizedLabels: normalizeManagedTaxonomyLabels(parsed.localized_labels),
            });
            return NextResponse.json({ success: true, data: result }, { status: 201 });
        }

        if (action === 'update-subcategory') {
            const parsed = managedSubcategoryUpdateSchema.parse(body);
            const result = await managedUpdateSubcategory(parsed.id, {
                name: parsed.name,
                description: parsed.description ?? null,
                isVisible: parsed.is_visible ?? true,
                localizedLabels: normalizeManagedTaxonomyLabels(parsed.localized_labels),
            });
            return NextResponse.json({ success: true, data: result });
        }

        if (action === 'delete-subcategory') {
            const parsed = managedDeleteSubcategorySchema.parse(body);
            await managedDeleteSubcategory(parsed.id, parsed.replacement_subcategory_id ?? null);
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
