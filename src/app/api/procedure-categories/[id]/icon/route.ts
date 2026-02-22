import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { requireAdmin } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parseId(input: string): number {
    const parsed = Number.parseInt(input, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const categoryId = parseId(id);

        const { rows: existingRows } = await query(
            'SELECT id FROM procedure_categories WHERE id = $1',
            [categoryId]
        );
        if (!existingRows[0]) {
            return error('Category not found', 404);
        }

        const form = await request.formData();
        const icon = form.get('icon');

        if (!(icon instanceof File) || icon.size <= 0) {
            return error('No icon file uploaded', 400);
        }

        const processed = await processUploadedImage(icon);

        await query(
            'UPDATE procedure_categories SET icon_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [processed.webpUrl, categoryId]
        );

        const { rows } = await query('SELECT * FROM procedure_categories WHERE id = $1', [
            categoryId,
        ]);
        return success({
            ...rows[0],
            original_name: icon.name,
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
        log.error('Error uploading procedure category icon', {
            route: '/api/procedure-categories/[id]/icon',
            error: e,
        });
        return error('Failed to upload category icon', 500);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const categoryId = parseId(id);

        const { rows: existingRows } = await query(
            'SELECT id FROM procedure_categories WHERE id = $1',
            [categoryId]
        );
        if (!existingRows[0]) {
            return error('Category not found', 404);
        }

        await query(
            'UPDATE procedure_categories SET icon_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
            [categoryId]
        );

        const { rows } = await query('SELECT * FROM procedure_categories WHERE id = $1', [
            categoryId,
        ]);
        return success(rows[0]);
    } catch (e) {
        log.error('Error deleting procedure category icon', {
            route: '/api/procedure-categories/[id]/icon',
            error: e,
        });
        return error('Failed to delete category icon', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
