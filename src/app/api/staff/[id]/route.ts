import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { PERMISSIONS, requirePermission } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

function parseId(input: string): number {
    const parsed = Number.parseInt(input, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

function toBool(input: unknown, fallback: boolean): boolean {
    if (typeof input === 'boolean') return input;
    if (typeof input === 'number') return input !== 0;
    if (typeof input === 'string') {
        const n = input.trim().toLowerCase();
        if (n === 'true' || n === '1') return true;
        if (n === 'false' || n === '0') return false;
    }
    return fallback;
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const staffId = parseId(id);

        const { rows } = await query('SELECT * FROM staff WHERE id = $1', [staffId]);
        if (!rows[0]) {
            return error('Staff member not found', 404);
        }

        const lang = request.nextUrl.searchParams.get('lang');
        if (lang && lang !== 'pl') {
            const { rows: translations } = await query<{ field_name: string; value: string }>(
                `SELECT field_name, value
                 FROM content_translations
                 WHERE entity_type = 'staff' AND lang = $1 AND entity_id = $2`,
                [lang, staffId]
            );
            if (translations.length > 0) {
                const translated: Record<string, string> = {};
                for (const t of translations) {
                    if (t.value) translated[t.field_name] = t.value;
                }
                return success({ ...rows[0], ...translated });
            }
        }

        return success(rows[0]);
    } catch (e) {
        console.error('Error fetching staff member:', e);
        return error('Failed to fetch staff member', 500);
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const staffId = parseId(id);

        const { rows: existingRows } = await query('SELECT * FROM staff WHERE id = $1', [staffId]);
        const existing = existingRows[0] as Record<string, unknown> | undefined;
        if (!existing) {
            return error('Staff member not found', 404);
        }

        const contentType = request.headers.get('content-type') ?? '';
        let body: Record<string, unknown> = {};

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const uploadedImage = form.get('image');
            if (uploadedImage instanceof File && uploadedImage.size > 0) {
                return Response.json(
                    { success: false, error: 'Direct staff image upload not migrated yet. Upload image first and pass image_url.' },
                    { status: 501 }
                );
            }
            for (const [key, value] of form.entries()) {
                if (!(value instanceof File)) body[key] = value;
            }
        } else {
            body = (await request.json()) as Record<string, unknown>;
        }

        const name = body.name !== undefined ? String(body.name).trim() : existing.name;
        const title = body.title !== undefined ? String(body.title).trim() : existing.title;
        const specialization = body.specialization !== undefined ? String(body.specialization).trim() || null : existing.specialization;
        const bio = body.bio !== undefined ? String(body.bio).trim() || null : existing.bio;
        const email = body.email !== undefined ? String(body.email).trim() || null : existing.email;
        const phone = body.phone !== undefined ? String(body.phone).trim() || null : existing.phone;
        const orderIndex = body.order_index !== undefined ? Number(body.order_index) : existing.order_index;
        const isActive = body.is_active !== undefined ? (toBool(body.is_active, true) ? 1 : 0) : existing.is_active;
        const consultationStatus = body.consultation_status !== undefined ? String(body.consultation_status) : existing.consultation_status;
        const imageUrl = body.image_url !== undefined ? String(body.image_url).trim() || null : existing.image_url;

        await query(
            `UPDATE staff SET
                name = $1, title = $2, specialization = $3, bio = $4,
                image_url = $5, email = $6, phone = $7, order_index = $8,
                is_active = $9, consultation_status = $10, updated_at = CURRENT_TIMESTAMP
             WHERE id = $11`,
            [name, title, specialization, bio, imageUrl, email, phone, orderIndex, isActive, consultationStatus, staffId]
        );

        const { rows } = await query('SELECT * FROM staff WHERE id = $1', [staffId]);
        return success(rows[0]);
    } catch (e) {
        console.error('Error updating staff member:', e);
        return error('Failed to update staff member', 500);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const staffId = parseId(id);

        const { rows } = await query('SELECT * FROM staff WHERE id = $1', [staffId]);
        if (!rows[0]) {
            return error('Staff member not found', 404);
        }

        await query("DELETE FROM content_translations WHERE entity_type = 'staff' AND entity_id = $1", [staffId]);
        await query("DELETE FROM profiles_media WHERE entity_type = 'staff' AND entity_id = $1", [staffId]);
        await query('DELETE FROM staff_calendar WHERE staff_id = $1', [staffId]);
        await query('DELETE FROM staff_blocked_times WHERE staff_id = $1', [staffId]);
        await query('DELETE FROM staff_procedures WHERE staff_id = $1', [staffId]);
        await query('UPDATE news SET author_id = NULL WHERE author_id = $1', [staffId]);
        await query('DELETE FROM staff WHERE id = $1', [staffId]);

        return success({ message: 'Staff member deleted successfully' });
    } catch (e) {
        console.error('Error deleting staff member:', e);
        return error('Failed to delete staff member: ' + (e instanceof Error ? e.message : String(e)), 500);
    }
}

export const POST = methodNotAllowed('POST');
