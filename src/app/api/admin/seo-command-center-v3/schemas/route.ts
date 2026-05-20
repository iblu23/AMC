/**
 * SEO Command Center v3 - Schema Registry API
 * 
 * CRUD operations for JSON-LD schemas.
 * 
 * @route GET /api/admin/seo-command-center-v3/schemas
 * @route POST /api/admin/seo-command-center-v3/schemas
 */

import { NextRequest } from 'next/server';
import { requireAdminRole, requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { schemaRegistry, PAGE_SCHEMA_MAP } from '@/features/seo/services/schemaRegistry';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import type { SupportedLocale } from '@/features/seo/types/seoCommandCenter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/schemas';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const pageKey = searchParams.get('pageKey');
    const locale = searchParams.get('locale') as SupportedLocale | null;
    const schemaId = searchParams.get('id');

    try {
        if (schemaId) {
            // Get specific schema by ID
            const schema = await schemaRegistry.getSchemaById(schemaId);
            if (!schema) {
                return error('Schema not found', 404);
            }
            return success(schema);
        }

        if (pageKey && locale) {
            // Get schemas for a specific page
            const schemas = await schemaRegistry.getSchemasByPage(pageKey, locale);
            return success({ schemas });
        }

        // Get schema templates — optionally scoped to a page key
        const templatesForPage = searchParams.get('templates') === 'true' && pageKey
            ? schemaRegistry.getTemplatesByPage(pageKey)
            : schemaRegistry.getAllTemplates();
        const pageMap = pageKey ? (PAGE_SCHEMA_MAP[pageKey] ?? null) : null;
        return success({ templates: templatesForPage, pageSchemaTypes: pageMap });
    } catch (e) {
        log.error('Failed to fetch schemas', { route: ROUTE, error: e });
        return error('Failed to fetch schemas', 500);
    }
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();
        
        // Validate required fields
        if (!body.pageKey || !body.locale || !body.schemaType || !body.name) {
            return error('Missing required fields: pageKey, locale, schemaType, name', 400);
        }

        // Duplicate guard: reject if a schema of this type already exists for this page+locale
        const isDuplicate = await schemaRegistry.hasSchemaForPage(
            body.pageKey,
            body.locale,
            body.schemaType
        );
        if (isDuplicate && !body.allowDuplicate) {
            return error(
                `A schema of type '${body.schemaType}' already exists for page '${body.pageKey}' (${body.locale}). Pass allowDuplicate:true to override.`,
                409
            );
        }

        // Validate JSON if provided
        if (body.rawJson) {
            const validation = schemaRegistry.validateSchemaJson(body.rawJson);
            if (!validation.valid && body.requireValid) {
                return error('Invalid JSON-LD schema', 400);
            }
        }

        const schema = await schemaRegistry.createSchema({
            pageKey: body.pageKey,
            locale: body.locale,
            schemaType: body.schemaType,
            name: body.name,
            jsonLd: body.jsonLd ?? {},
            rawJson: body.rawJson ?? JSON.stringify(body.jsonLd ?? {}),
            isActive: body.isActive ?? true,
            priority: body.priority ?? 0,
            autoGenerate: body.autoGenerate ?? false,
            aiGenerated: body.aiGenerated ?? false,
            validated: body.validated ?? false,
            validationErrors: body.validationErrors,
            parentSchemaId: body.parentSchemaId,
            updatedBy: auth.user?.id,
        });

        if (!schema) {
            return error('Failed to create schema', 500);
        }

        log.info('Schema created', {
            route: ROUTE,
            adminId: auth.user?.id,
            schemaId: schema.id,
        });

        return success(schema);
    } catch (e) {
        log.error('Failed to create schema', { route: ROUTE, error: e });
        return error('Failed to create schema', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
