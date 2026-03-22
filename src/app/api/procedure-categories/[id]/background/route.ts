import { NextRequest } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { db, success, error } from '@/db/drizzle';
import { procedureCategories } from '@/db/schema';
import { log } from '@/lib/logger';
import { toApiRow } from '../../_lib';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { requireAdmin } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parseId(input: string): number {
    const parsed = Number.parseInt(input, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

async function POSTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const categoryId = parseId(id);

        const [existing] = await db
            .select({ id: procedureCategories.id })
            .from(procedureCategories)
            .where(eq(procedureCategories.id, categoryId));

        if (!existing) {
            return error('Category not found', 404);
        }

        const form = await request.formData();
        const background = form.get('background');

        if (!(background instanceof File) || background.size <= 0) {
            return error('No background file uploaded', 400);
        }

        const processed = await processUploadedImage(background);

        const [updated] = await db
            .update(procedureCategories)
            .set({ backgroundImageUrl: processed.webpUrl, updatedAt: sql`CURRENT_TIMESTAMP` })
            .where(eq(procedureCategories.id, categoryId))
            .returning();

        return success({
            ...toApiRow(updated),
            original_name: background.name,
            original_url: processed.originalUrl,
            webp_url: processed.webpUrl,
            avif_url: processed.avifUrl,
            storage_folder: processed.storageFolder,
        });
    } catch (e) {
        if (e instanceof UnsupportedImageFormatError) {
            return error(e.message, 415);
        }
        if (e instanceof ImageUploadValidationError) {
            return error(e.message, 400);
        }
        log.error('Error uploading procedure category background', {
            route: '/api/procedure-categories/[id]/background',
            error: e,
        });
        return error('Failed to upload category background', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/procedure-categories/[id]/background' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const categoryId = parseId(id);

        const [existing] = await db
            .select({ id: procedureCategories.id })
            .from(procedureCategories)
            .where(eq(procedureCategories.id, categoryId));

        if (!existing) {
            return error('Category not found', 404);
        }

        const [updated] = await db
            .update(procedureCategories)
            .set({ backgroundImageUrl: null, updatedAt: sql`CURRENT_TIMESTAMP` })
            .where(eq(procedureCategories.id, categoryId))
            .returning();

        return success(toApiRow(updated));
    } catch (e) {
        log.error('Error deleting procedure category background', {
            route: '/api/procedure-categories/[id]/background',
            error: e,
        });
        return error('Failed to delete category background', 500);
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/procedure-categories/[id]/background' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
