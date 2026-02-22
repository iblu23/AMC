import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { PERMISSIONS, requirePermission } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { rows } = await query(
            `SELECT pc.*, au.name AS sent_by_name
             FROM patient_communications pc
             LEFT JOIN admin_users au ON pc.sent_by = au.id
             WHERE pc.patient_id = $1
             ORDER BY pc.sent_at DESC`,
            [params.patientId]
        );

        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching patient communications:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch communications' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            type?: 'email' | 'sms' | 'call' | 'note' | string;
            subject?: string;
            content?: string;
        };

        if (!body.type || !body.content) {
            return NextResponse.json(
                { success: false, error: 'Type and content are required' },
                { status: 400 }
            );
        }

        const { rows: patientRows } = await query('SELECT id FROM patients WHERE id = $1', [
            params.patientId,
        ]);
        if (!patientRows[0]) {
            return NextResponse.json(
                { success: false, error: 'Patient not found' },
                { status: 404 }
            );
        }

        const { rows: insertRows } = await query<{ id: number }>(
            `INSERT INTO patient_communications (patient_id, type, subject, content, sent_by)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id`,
            [params.patientId, body.type, body.subject ?? null, body.content, auth.user.id]
        );

        const { rows } = await query(
            `SELECT pc.*, au.name AS sent_by_name
             FROM patient_communications pc
             LEFT JOIN admin_users au ON pc.sent_by = au.id
             WHERE pc.id = $1`,
            [insertRows[0].id]
        );

        return NextResponse.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (error) {
        console.error('Error adding communication:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to add communication' },
            { status: 500 }
        );
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
