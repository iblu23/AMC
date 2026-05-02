import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

type GalleryPhotoApiRecord = {
    id: number;
    section_key: string;
    filename: string | null;
    original_name: string | null;
    url: string;
    thumbnail_url: string | null;
    alt_text: string | null;
    order_index: number;
    original_url: string | null;
    webp_url: string | null;
    avif_url: string | null;
    storage_folder: string | null;
    size: number | null;
    mime_type: string | null;
    width: number | null;
    height: number | null;
    created_at: string;
};

const PREFERRED_GALLERY_URL_SQL =
    'COALESCE(gsp.avif_url, gsp.webp_url, gsp.thumbnail_url, gsp.url, gsp.original_url)';
const PREFERRED_GALLERY_THUMBNAIL_SQL =
    'COALESCE(gsp.thumbnail_url, gsp.webp_url, gsp.avif_url, gsp.url, gsp.original_url)';

function isSchemaCompatibilityError(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const code = 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
    return code === '42P01' || code === '42703';
}

async function GETHandler(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const sectionKeysParam = searchParams.get('sections');

        let sectionKeys: string[] | undefined;
        if (sectionKeysParam) {
            sectionKeys = sectionKeysParam
                .split(',')
                .map((key) => key.trim())
                .filter((key) => key.length > 0);
        }

        const result = await query<GalleryPhotoApiRecord>(
            `
                SELECT
                    gsp.id,
                    gsp.section_key,
                    COALESCE(gsp.filename, gsp.original_name) AS filename,
                    gsp.original_name,
                    ${PREFERRED_GALLERY_URL_SQL} AS url,
                    ${PREFERRED_GALLERY_THUMBNAIL_SQL} AS thumbnail_url,
                    gsp.alt_text,
                    gsp.order_index,
                    gsp.original_url,
                    gsp.webp_url,
                    gsp.avif_url,
                    gsp.storage_folder,
                    gsp.size,
                    gsp.mime_type,
                    gsp.width,
                    gsp.height,
                    gsp.created_at
                FROM gallery_section_photos gsp
                INNER JOIN gallery_sections gs ON gs.section_key = gsp.section_key
                WHERE COALESCE(gs.is_active::int, 0) = 1
                  AND ($1::text[] IS NULL OR gs.section_key = ANY($1::text[]))
                ORDER BY gs.order_index ASC, gsp.order_index ASC, gsp.created_at DESC
            `,
            [sectionKeys && sectionKeys.length > 0 ? sectionKeys : null]
        );

        return success(result.rows);
    } catch (e) {
        if (isSchemaCompatibilityError(e)) {
            log.warn(
                'Gallery photos endpoint falling back to empty list due to schema compatibility',
                {
                    route: '/api/gallery-sections/photos/all',
                    error: e,
                }
            );
            return success([]);
        }

        log.error('Error fetching all gallery photos', {
            route: '/api/gallery-sections/photos/all',
            error: e,
        });
        return error('Failed to fetch gallery photos', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/gallery-sections/photos/all' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
