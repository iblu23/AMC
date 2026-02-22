import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { PERMISSIONS, requirePermission } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { searchParams } = request.nextUrl;
        const search = searchParams.get('search');
        const activeOnly = searchParams.get('active_only') ?? 'true';
        const page = parseInt(searchParams.get('page') ?? '1', 10);
        const limit = parseInt(searchParams.get('limit') ?? '50', 10);
        const offset = (page - 1) * limit;

        const conditions: string[] = [];
        const params: unknown[] = [];
        let paramIdx = 1;

        if (activeOnly === 'true') {
            conditions.push('is_active = 1');
        }
        if (search) {
            conditions.push(
                `(first_name ILIKE $${paramIdx} OR last_name ILIKE $${paramIdx} OR email ILIKE $${paramIdx} OR phone ILIKE $${paramIdx})`
            );
            params.push(`%${search}%`);
            paramIdx += 1;
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const { rows: patients } = await query(
            `SELECT * FROM patients ${whereClause}
             ORDER BY last_name, first_name
             LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
            [...params, limit, offset]
        );

        const countResult = await query<{ total: string }>(
            `SELECT COUNT(*) AS total FROM patients ${whereClause}`,
            params
        );
        const total = parseInt(countResult.rows[0]?.total ?? '0', 10);

        return NextResponse.json({
            success: true,
            data: patients,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error('Error fetching patients:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch patients' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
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
        };

        const { first_name, last_name, email, phone, date_of_birth, pesel, address, medical_history, notes } = body;

        if (!first_name || !last_name) {
            return NextResponse.json(
                { success: false, error: 'First name and last name are required' },
                { status: 400 }
            );
        }

        if (email) {
            const { rows: emailRows } = await query('SELECT id FROM patients WHERE email = $1', [email]);
            if (emailRows[0]) {
                return NextResponse.json(
                    { success: false, error: 'A patient with this email already exists' },
                    { status: 400 }
                );
            }
        }

        const { rows } = await query(
            `INSERT INTO patients (first_name, last_name, email, phone, date_of_birth, pesel, address, medical_history, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING *`,
            [
                first_name,
                last_name,
                email ?? null,
                phone ?? null,
                date_of_birth ?? null,
                pesel ?? null,
                address ?? null,
                medical_history
                    ? typeof medical_history === 'string'
                        ? medical_history
                        : JSON.stringify(medical_history)
                    : null,
                notes ?? null,
            ]
        );

        return NextResponse.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (error) {
        console.error('Error creating patient:', error);
        return NextResponse.json({ success: false, error: 'Failed to create patient' }, { status: 500 });
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
