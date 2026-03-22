import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { PERMISSIONS, requirePermission } from '../../../../auth';
import { methodNotAllowed } from '../../../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getCertificationCategory(staffId: number): string {
    return `staff-certification-${staffId}`;
}

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; photoId: string }> }
) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;

    const { id, photoId } = await params;
    const staffId = Number.parseInt(id, 10);
    const photoIdNum = Number.parseInt(photoId, 10);

    if (Number.isNaN(staffId) || Number.isNaN(photoIdNum)) {
        return NextResponse.json({ success: false, error: 'Invalid ID' }, { status: 400 });
    }

    try {
        const category = getCertificationCategory(staffId);

        // Verify the photo belongs to this staff member
        const existing = await query('SELECT id FROM images WHERE id = $1 AND category = $2', [
            photoIdNum,
            category,
        ]);

        if (existing.rows.length === 0) {
            return NextResponse.json({ success: false, error: 'Photo not found' }, { status: 404 });
        }

        // Delete the photo
        await query('DELETE FROM images WHERE id = $1', [photoIdNum]);

        return NextResponse.json({ success: true });
    } catch (error) {
        log.error('Error deleting certification photo', { staffId, photoId: photoIdNum, error });
        return NextResponse.json(
            { success: false, error: 'Failed to delete photo' },
            { status: 500 }
        );
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/staff/[id]/certifications/photos/[photoId]' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
