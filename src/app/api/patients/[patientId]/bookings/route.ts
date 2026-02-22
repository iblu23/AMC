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
            `SELECT pb.*,
                    s.name AS staff_name,
                    s.title AS staff_title,
                    p.name AS procedure_name,
                    p.category AS procedure_category
             FROM patient_bookings pb
             LEFT JOIN staff s ON pb.staff_id = s.id
             LEFT JOIN procedures p ON pb.procedure_id = p.id
             WHERE pb.patient_id = $1
             ORDER BY pb.booking_date DESC`,
            [params.patientId]
        );

        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching patient bookings:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch patient bookings' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            staff_id?: number;
            procedure_id?: number;
            booking_date?: string;
            notes?: string;
        };

        if (!body.booking_date) {
            return NextResponse.json(
                { success: false, error: 'Booking date is required' },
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
            `INSERT INTO patient_bookings (patient_id, staff_id, procedure_id, booking_date, notes)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id`,
            [
                params.patientId,
                body.staff_id ?? null,
                body.procedure_id ?? null,
                body.booking_date,
                body.notes ?? null,
            ]
        );

        const { rows } = await query(
            `SELECT pb.*, s.name AS staff_name, s.title AS staff_title, p.name AS procedure_name
             FROM patient_bookings pb
             LEFT JOIN staff s ON pb.staff_id = s.id
             LEFT JOIN procedures p ON pb.procedure_id = p.id
             WHERE pb.id = $1`,
            [insertRows[0].id]
        );

        return NextResponse.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (error) {
        console.error('Error creating patient booking:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to create booking' },
            { status: 500 }
        );
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
