import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import {
    successResponse,
    errorResponse,
    paginatedResponse,
    handleApiError,
} from '@/lib/api-helpers';

export async function GET(request: NextRequest) {
    try {
        requireAdmin(request);
        const { searchParams } = request.nextUrl;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '50');
        const search = searchParams.get('search');
        const activeOnly = searchParams.get('active_only') !== 'false';
        const offset = (page - 1) * limit;

        const where: Record<string, unknown> = {};
        if (activeOnly) where.isActive = 1;
        if (search) {
            where.OR = [
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
            ];
        }

        const [total, patients] = await Promise.all([
            prisma.patient.count({ where }),
            prisma.patient.findMany({
                where,
                orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
                skip: offset,
                take: limit,
            }),
        ]);

        return paginatedResponse(patients, { page, limit, total });
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        requireAdmin(request);
        const body = await request.json();

        if (!body.first_name || !body.last_name) {
            return errorResponse('First name and last name are required', 400);
        }

        const patient = await prisma.patient.create({
            data: {
                firstName: body.first_name,
                lastName: body.last_name,
                email: body.email || null,
                phone: body.phone || null,
                dateOfBirth: body.date_of_birth ? new Date(body.date_of_birth) : null,
                pesel: body.pesel || null,
                address: body.address || null,
                medicalHistory: body.medical_history ? JSON.stringify(body.medical_history) : null,
                notes: body.notes || null,
            },
        });

        return successResponse(patient, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
