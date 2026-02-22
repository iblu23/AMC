import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { PERMISSIONS, requirePermission } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { rows } = await query('SELECT * FROM patients WHERE id = $1', [params.patientId]);
        const patient = rows[0] as Record<string, unknown> | undefined;

        if (!patient) {
            return NextResponse.json(
                { success: false, error: 'Patient not found' },
                { status: 404 }
            );
        }

        if (typeof patient.medical_history === 'string') {
            try {
                patient.medical_history = JSON.parse(patient.medical_history);
            } catch {
                // Keep original value if not valid JSON.
            }
        }

        return NextResponse.json({ success: true, data: patient });
    } catch (error) {
        console.error('Error fetching patient:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch patient' },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { rows: existingRows } = await query('SELECT * FROM patients WHERE id = $1', [
            params.patientId,
        ]);
        const existing = existingRows[0] as Record<string, unknown> | undefined;
        if (!existing) {
            return NextResponse.json(
                { success: false, error: 'Patient not found' },
                { status: 404 }
            );
        }

        const body = (await request.json()) as {
            first_name?: string;
            last_name?: string;
            email?: string;
            phone?: string;
            date_of_birth?: string;
            pesel?: string;
            address?: string;
            medical_history?: string | Record<string, unknown>;
            notes?: string;
            is_active?: boolean;
        };

        const {
            first_name,
            last_name,
            email,
            phone,
            date_of_birth,
            pesel,
            address,
            medical_history,
            notes,
            is_active,
        } = body;

        if (email && email !== existing.email) {
            const { rows: emailRows } = await query(
                'SELECT id FROM patients WHERE email = $1 AND id != $2',
                [email, params.patientId]
            );
            if (emailRows[0]) {
                return NextResponse.json(
                    { success: false, error: 'A patient with this email already exists' },
                    { status: 400 }
                );
            }
        }

        await query(
            `UPDATE patients
             SET first_name = $1,
                 last_name = $2,
                 email = $3,
                 phone = $4,
                 date_of_birth = $5,
                 pesel = $6,
                 address = $7,
                 medical_history = $8,
                 notes = $9,
                 is_active = $10,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $11`,
            [
                first_name ?? existing.first_name,
                last_name ?? existing.last_name,
                email !== undefined ? email : existing.email,
                phone !== undefined ? phone : existing.phone,
                date_of_birth !== undefined ? date_of_birth : existing.date_of_birth,
                pesel !== undefined ? pesel : existing.pesel,
                address !== undefined ? address : existing.address,
                medical_history !== undefined
                    ? typeof medical_history === 'string'
                        ? medical_history
                        : JSON.stringify(medical_history)
                    : existing.medical_history,
                notes !== undefined ? notes : existing.notes,
                is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
                params.patientId,
            ]
        );

        const { rows } = await query('SELECT * FROM patients WHERE id = $1', [params.patientId]);
        return NextResponse.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating patient:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to update patient' },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { rows } = await query('SELECT id FROM patients WHERE id = $1', [params.patientId]);
        if (!rows[0]) {
            return NextResponse.json(
                { success: false, error: 'Patient not found' },
                { status: 404 }
            );
        }

        await query('DELETE FROM patients WHERE id = $1', [params.patientId]);
        return NextResponse.json({ success: true, message: 'Patient deleted successfully' });
    } catch (error) {
        console.error('Error deleting patient:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to delete patient' },
            { status: 500 }
        );
    }
}

export const POST = methodNotAllowed('POST');
