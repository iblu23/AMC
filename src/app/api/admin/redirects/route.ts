/**
 * Admin Redirects API — GET / POST
 *
 * GET: List redirects with pagination and filters
 * POST: Create new redirect
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
    getRedirects,
    createRedirect,
    bulkDeleteRedirect,
    bulkResetHitCounts,
    bulkImportRedirects,
    getRedirectStats,
    detectRedirectChains,
    detectRedirectLoops,
    type RedirectType,
    type BulkRedirectImport,
} from '@/server/repositories/redirects.repository';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { invalidateRedirectCache } from '@/middleware/redirects';

const createSchema = z.object({
    sourcePath: z.string().min(1, 'Source path is required'),
    destinationPath: z.string().min(1, 'Destination path is required'),
    type: z.enum(['permanent', 'temporary', 'permanent_repost']).default('permanent'),
    isActive: z.number().int().min(0).max(1).default(1),
    notes: z.string().optional(),
});

const listQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    isActive: z.coerce.number().int().min(0).max(1).optional(),
    type: z.enum(['permanent', 'temporary', 'permanent_repost']).optional(),
    search: z.string().optional(),
    hasHits: z.enum(['true', 'false']).optional(),
    unusedSinceDays: z.coerce.number().int().min(1).optional(),
});

const bulkActionSchema = z.object({
    action: z.enum(['delete', 'resetHits']),
    ids: z.array(z.number().int()).min(1),
});

const bulkImportSchema = z.object({
    redirects: z
        .array(
            z.object({
                sourcePath: z.string().min(1),
                destinationPath: z.string().min(1),
                type: z.enum(['permanent', 'temporary', 'permanent_repost']).optional(),
                notes: z.string().optional(),
            })
        )
        .min(1),
    options: z.object({
        skipDuplicates: z.boolean().default(true),
        updateExisting: z.boolean().default(false),
    }).optional(),
});

/**
 * GET /api/admin/redirects
 *
 * Query params:
 * - page: number (default 1)
 * - limit: number (default 50, max 100)
 * - isActive: 0 | 1
 * - type: permanent | temporary | permanent_repost
 * - search: string (searches source, destination, notes)
 * - hasHits: true | false
 * - unusedSinceDays: number (days since last hit)
 */
const GETHandler = withErrorHandling(async (request: NextRequest) => {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);

    const query = listQuerySchema.parse({
        page: searchParams.get('page') ?? undefined,
        limit: searchParams.get('limit') ?? undefined,
        isActive: searchParams.get('isActive') ?? undefined,
        type: searchParams.get('type') ?? undefined,
        search: searchParams.get('search') ?? undefined,
        hasHits: searchParams.get('hasHits') ?? undefined,
        unusedSinceDays: searchParams.get('unusedSinceDays') ?? undefined,
    });

    const filters = {
        ...(query.isActive !== undefined && { isActive: query.isActive }),
        ...(query.type && { type: query.type as RedirectType }),
        ...(query.search && { search: query.search }),
        ...(query.hasHits && { hasHits: query.hasHits === 'true' }),
        ...(query.unusedSinceDays && { unusedSinceDays: query.unusedSinceDays }),
    };

    const pagination = { page: query.page, limit: query.limit };

    const result = await getRedirects(filters, pagination);

    return success(result);
}, { route: 'redirects-list' });

export { GETHandler as GET };

/**
 * POST /api/admin/redirects
 *
 * Create a new redirect or perform bulk actions.
 *
 * Body for create:
 * {
 *   sourcePath: string,
 *   destinationPath: string,
 *   type?: "permanent" | "temporary" | "permanent_repost",
 *   isActive?: 0 | 1,
 *   notes?: string
 * }
 *
 * Body for bulk action:
 * {
 *   action: "delete" | "resetHits",
 *   ids: number[]
 * }
 *
 * Body for bulk import:
 * {
 *   redirects: Array<{
 *     sourcePath: string,
 *     destinationPath: string,
 *     type?: string,
 *     notes?: string
 *   }>,
 *   options?: { skipDuplicates?: boolean, updateExisting?: boolean }
 * }
 */
const POSTHandler = withErrorHandling(async (request: NextRequest) => {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const body = await request.json();

    // Check for bulk action
    if (body.action && body.ids) {
        const bulkAction = bulkActionSchema.parse(body);

        if (bulkAction.action === 'delete') {
            const deleted = await bulkDeleteRedirect(bulkAction.ids);
            // Invalidate cache so changes take effect immediately
            await invalidateRedirectCache();
            return success({ deleted }, { message: `${deleted} redirects deleted` });
        }

        if (bulkAction.action === 'resetHits') {
            const reset = await bulkResetHitCounts(bulkAction.ids);
            return success({ reset }, { message: `${reset} redirect hit counts reset` });
        }
    }

    // Check for bulk import
    if (body.redirects && Array.isArray(body.redirects)) {
        const importData = bulkImportSchema.parse(body);
        const items: BulkRedirectImport[] = importData.redirects.map((r) => ({
            sourcePath: r.sourcePath,
            destinationPath: r.destinationPath,
            type: r.type,
            notes: r.notes,
        }));

        const result = await bulkImportRedirects(items, importData.options ?? { skipDuplicates: true, updateExisting: false });
        // Invalidate cache so new redirects take effect immediately
        await invalidateRedirectCache();

        return success(result, { message: `Import complete: ${result.created} created, ${result.updated} updated, ${result.skipped} skipped` });
    }

    // Single create
    const data = createSchema.parse(body);
    const redirect = await createRedirect(data);
    // Invalidate cache so new redirect takes effect immediately
    await invalidateRedirectCache();

    return success(redirect, { message: 'Redirect created successfully' });
}, { route: 'redirects-create' });

export { POSTHandler as POST };
