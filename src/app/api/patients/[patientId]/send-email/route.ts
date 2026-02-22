import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { PERMISSIONS, requirePermission } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as { subject?: string; message?: string };
        if (!body.message) {
            return NextResponse.json(
                { success: false, error: 'Message is required' },
                { status: 400 }
            );
        }

        const { rows } = await query('SELECT * FROM patients WHERE id = $1', [params.patientId]);
        const patient = rows[0];
        if (!patient) {
            return NextResponse.json(
                { success: false, error: 'Patient not found' },
                { status: 404 }
            );
        }
        if (!patient.email) {
            return NextResponse.json(
                { success: false, error: 'Patient has no email address' },
                { status: 400 }
            );
        }

        await query(
            `INSERT INTO patient_communications (patient_id, type, subject, content, sent_by)
             VALUES ($1, 'email', $2, $3, $4)`,
            [params.patientId, body.subject ?? 'No subject', body.message, auth.user.id]
        );

        return NextResponse.json({ success: true, message: 'Email logged (integration pending)' });
    } catch (error) {
        console.error('Error sending email:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to send email' },
            { status: 500 }
        );
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
