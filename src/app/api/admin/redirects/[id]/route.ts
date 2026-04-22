/**
 * Admin Redirect API — GET / PUT / DELETE /id
 *
 * GET: Get single redirect
 * PUT: Update redirect
 * DELETE: Delete redirect
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
    getRedirectById,
    updateRedirect,
    deleteRedirect,
    resetRedirectHitCount,
    type RedirectType,
} from '@/server/repositories/redirects.repository';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { invalidateRedirectCache } from '@/middleware/redirects';

const updateSchema = z.object({
    sourcePath: z.string().min(1).optional(),
    destinationPath: z.string().min(1).optional(),
    type: z.enum(['permanent', 'temporary', 'permanent_repost']).optional(),
    isActive: z.number().int().min(0).max(1).optional(),
    notes: z.string().optional(),
});

interface RouteContext {
    params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/redirects/:id
 */
const GETHandler = withErrorHandling(async (request: NextRequest, context: RouteContext) => {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { id: idStr } = await context.params;
    const id = parseInt(idStr, 10);

    if (Number.isNaN(id)) {
        return error('Invalid redirect ID', 400);
    }

    const redirect = await getRedirectById(id);

    if (!redirect) {
        return error('Redirect not found', 404);
    }

    return success(redirect);
}, { route: 'redirect-get' });

export { GETHandler as GET };

/**
 * PUT /api/admin/redirects/:id
 *
 * Body:
 * {
 *   sourcePath?: string,
 *   destinationPath?: string,
 *   type?: "permanent" | "temporary" | "permanent_repost",
 *   isActive?: 0 | 1,
 *   notes?: string
 * }
 */
const PUTHandler = withErrorHandling(async (request: NextRequest, context: RouteContext) => {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { id: idStr } = await context.params;
    const id = parseInt(idStr, 10);

    if (Number.isNaN(id)) {
        return error('Invalid redirect ID', 400);
    }

    const body = await request.json();
    const data = updateSchema.parse(body);

    const redirect = await updateRedirect(id, data);

    if (!redirect) {
        return error('Redirect not found', 404);
    }

    // Invalidate cache so changes take effect immediately
    await invalidateRedirectCache();

    return success(redirect, { message: 'Redirect updated successfully' });
}, { route: 'redirect-update' });

export { PUTHandler as PUT };

/**
 * DELETE /api/admin/redirects/:id
 */
const DELETEHandler = withErrorHandling(async (request: NextRequest, context: RouteContext) => {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { id: idStr } = await context.params;
    const id = parseInt(idStr, 10);

    if (Number.isNaN(id)) {
        return error('Invalid redirect ID', 400);
    }

    const deleted = await deleteRedirect(id);

    if (!deleted) {
        return error('Redirect not found', 404);
    }

    // Invalidate cache so changes take effect immediately
    await invalidateRedirectCache();

    return success({ deleted: true }, { message: 'Redirect deleted successfully' });
}, { route: 'redirect-delete' });

export { DELETEHandler as DELETE };
