/**
 * SEO Command Center v3 — Schema Registry [id] API
 *
 * Single schema operations: update, delete, toggle active, duplicate.
 *
 * @route GET    /api/admin/seo-command-center-v3/schemas/[id]
 * @route PUT    /api/admin/seo-command-center-v3/schemas/[id]
 * @route DELETE /api/admin/seo-command-center-v3/schemas/[id]
 * @route PATCH  /api/admin/seo-command-center-v3/schemas/[id]  (toggle active / duplicate)
 */

import { NextRequest } from 'next/server';
import { requireAdminRole, requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { schemaRegistry } from '@/features/seo/services/schemaRegistry';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import type { SupportedLocale } from '@/features/seo/types/seoCommandCenter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/schemas/[id]';

async function GETHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { id } = await context.params;
    const schema = await schemaRegistry.getSchemaById(id);
    if (!schema) return error('Schema not found', 404);
    return success(schema);
}

async function PUTHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    const { id } = await context.params;

    try {
        const body = await request.json() as Record<string, unknown>;

        if (body.rawJson && typeof body.rawJson === 'string') {
            const validation = schemaRegistry.validateSchemaJson(body.rawJson);
            if (!validation.valid && body.requireValid) {
                return error('Invalid JSON-LD schema', 400);
            }
        }

        const patch: Partial<import('@/features/seo/types/seoCommandCenter').JsonLdSchemaEntry> = {
            ...(body.pageKey !== undefined && { pageKey: body.pageKey as string }),
            ...(body.locale !== undefined && { locale: body.locale as SupportedLocale }),
            ...(body.schemaType !== undefined && { schemaType: body.schemaType as import('@/features/seo/types/seoCommandCenter').SchemaType }),
            ...(body.name !== undefined && { name: body.name as string }),
            ...(body.jsonLd !== undefined && { jsonLd: body.jsonLd as Record<string, unknown> }),
            ...(body.rawJson !== undefined && { rawJson: body.rawJson as string }),
            ...(body.isActive !== undefined && { isActive: body.isActive as boolean }),
            ...(body.priority !== undefined && { priority: body.priority as number }),
            ...(body.autoGenerate !== undefined && { autoGenerate: body.autoGenerate as boolean }),
            ...(body.aiGenerated !== undefined && { aiGenerated: body.aiGenerated as boolean }),
            ...(body.validated !== undefined && { validated: body.validated as boolean }),
            ...(body.validationErrors !== undefined && { validationErrors: body.validationErrors as string[] }),
            ...(body.parentSchemaId !== undefined && { parentSchemaId: body.parentSchemaId as string | null }),
        };
        const updated = await schemaRegistry.updateSchema(id, patch);

        if (!updated) return error('Schema not found', 404);

        log.info('Schema updated', { route: ROUTE, adminId: auth.user?.id, schemaId: id });
        return success(updated);
    } catch (e) {
        log.error('Failed to update schema', { route: ROUTE, error: e });
        return error('Failed to update schema', 500);
    }
}

async function DELETEHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    const { id } = await context.params;

    try {
        const deleted = await schemaRegistry.deleteSchema(id);
        if (!deleted) return error('Schema not found', 404);

        log.info('Schema deleted', { route: ROUTE, adminId: auth.user?.id, schemaId: id });
        return success({ deleted: true });
    } catch (e) {
        log.error('Failed to delete schema', { route: ROUTE, error: e });
        return error('Failed to delete schema', 500);
    }
}

async function PATCHHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    const { id } = await context.params;

    try {
        const body = await request.json() as Record<string, unknown>;
        const action = body.action as string | undefined;

        if (action === 'toggle') {
            const schema = await schemaRegistry.getSchemaById(id);
            if (!schema) return error('Schema not found', 404);
            const updated = await schemaRegistry.updateSchema(id, { isActive: !schema.isActive });
            if (!updated) return error('Failed to toggle schema', 500);
            log.info('Schema toggled', { route: ROUTE, adminId: auth.user?.id, schemaId: id, isActive: updated.isActive });
            return success(updated);
        }

        if (action === 'duplicate') {
            const duped = await schemaRegistry.duplicateSchema(
                id,
                body.pageKey as string | undefined,
                body.locale as SupportedLocale | undefined
            );
            if (!duped) return error('Schema not found or duplicate failed', 404);
            log.info('Schema duplicated', { route: ROUTE, adminId: auth.user?.id, sourceId: id, newId: duped.id });
            return success(duped);
        }

        if (action === 'validate') {
            const schema = await schemaRegistry.getSchemaById(id);
            if (!schema) return error('Schema not found', 404);
            const validation = schemaRegistry.validateSchemaJson(schema.rawJson || JSON.stringify(schema.jsonLd));
            const updated = await schemaRegistry.updateSchema(id, {
                validated: validation.valid,
                validationErrors: validation.errors.map((e) => e.message),
            });
            return success({ validation, schema: updated });
        }

        return error('Unknown action. Use toggle | duplicate | validate', 400);
    } catch (e) {
        log.error('Failed to patch schema', { route: ROUTE, error: e });
        return error('Failed to patch schema', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
export const DELETE = withErrorHandling(DELETEHandler, { route: ROUTE });
export const PATCH = withErrorHandling(PATCHHandler, { route: ROUTE });
