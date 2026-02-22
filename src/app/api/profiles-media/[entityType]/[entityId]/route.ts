import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ entityType: string; entityId: string }> }
) {
    try {
        const { entityType, entityId } = await params;

        const { rows: profilePhotos } = await query(
            `SELECT * FROM profiles_media
             WHERE entity_type = $1 AND entity_id = $2 AND media_type = 'profile'
             ORDER BY order_index ASC`,
            [entityType, parseInt(entityId)]
        );

        const { rows: descPhotos } = await query(
            `SELECT * FROM profiles_media
             WHERE entity_type = $1 AND entity_id = $2 AND media_type = 'desc'
             ORDER BY order_index ASC`,
            [entityType, parseInt(entityId)]
        );

        return success({
            profilePhoto: profilePhotos[0] || null,
            descPhotos,
        });
    } catch (e) {
        console.error('Error fetching profiles media:', e);
        return error('Failed to fetch profiles media', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
