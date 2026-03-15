import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import {
    addPatientBookingInService,
    addPatientCommunicationInService,
    createPatientInService,
    deletePatientInService,
    getPatientInService,
    listPatientBookingsInService,
    listPatientCommunicationsInService,
    listPatientsInService,
    PatientDomainError,
    sendPatientEmailInService,
    sendPatientSmsInService,
    updatePatientBookingInService,
    updatePatientInService,
} from '@/server/services/patientService';
import {
    addCommunicationSchema,
    addPatientBookingSchema,
    createPatientSchema,
    listPatientsQuerySchema,
    sendPatientEmailSchema,
    sendPatientSmsSchema,
    updatePatientBookingSchema,
    updatePatientSchema,
} from '@/server/validators/patient';

function handlePatientError(error: unknown, fallbackMessage: string): NextResponse {
    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    if (error instanceof PatientDomainError) {
        return NextResponse.json(
            {
                success: false,
                error: error.message,
            },
            { status: error.statusCode }
        );
    }

    return NextResponse.json(
        {
            success: false,
            error: fallbackMessage,
        },
        { status: 500 }
    );
}

export async function listPatients(request: Request) {
    try {
        const url = new URL(request.url);
        const query = listPatientsQuerySchema.parse({
            search: url.searchParams.get('search') ?? undefined,
            active_only: url.searchParams.get('active_only') ?? undefined,
            page: url.searchParams.get('page') ?? undefined,
            limit: url.searchParams.get('limit') ?? undefined,
        });

        const result = await listPatientsInService({
            search: query.search,
            activeOnly: query.active_only === 'true',
            page: query.page,
            limit: query.limit,
        });

        return NextResponse.json({
            success: true,
            data: result.patients,
            pagination: result.pagination,
        });
    } catch (error) {
        return handlePatientError(error, 'Failed to fetch patients');
    }
}

export async function createPatient(request: Request) {
    try {
        const body = await request.json();
        const payload = createPatientSchema.parse(body);
        const result = await createPatientInService(payload);
        return NextResponse.json({ success: true, data: result }, { status: 201 });
    } catch (error) {
        return handlePatientError(error, 'Failed to create patient');
    }
}

export async function getPatient(patientId: string) {
    try {
        const result = await getPatientInService(patientId);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handlePatientError(error, 'Failed to fetch patient');
    }
}

export async function updatePatient(request: Request, patientId: string) {
    try {
        const body = await request.json();
        const payload = updatePatientSchema.parse(body);
        const result = await updatePatientInService(patientId, payload);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handlePatientError(error, 'Failed to update patient');
    }
}

export async function removePatient(patientId: string) {
    try {
        await deletePatientInService(patientId);
        return NextResponse.json({ success: true, message: 'Patient archived successfully' });
    } catch (error) {
        return handlePatientError(error, 'Failed to delete patient');
    }
}

export async function listPatientCommunications(patientId: string) {
    try {
        const result = await listPatientCommunicationsInService(patientId);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handlePatientError(error, 'Failed to fetch communications');
    }
}

export async function addPatientCommunication(request: Request, patientId: string, sentBy: number) {
    try {
        const body = await request.json();
        const payload = addCommunicationSchema.parse(body);
        const result = await addPatientCommunicationInService({
            patientId,
            type: payload.type,
            subject: payload.subject ?? null,
            content: payload.content,
            sentBy,
        });
        return NextResponse.json({ success: true, data: result }, { status: 201 });
    } catch (error) {
        return handlePatientError(error, 'Failed to add communication');
    }
}

export async function listPatientBookings(patientId: string) {
    try {
        const result = await listPatientBookingsInService(patientId);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handlePatientError(error, 'Failed to fetch patient bookings');
    }
}

export async function addPatientBooking(request: Request, patientId: string) {
    try {
        const body = await request.json();
        const payload = addPatientBookingSchema.parse(body);
        const result = await addPatientBookingInService({
            patientId,
            staffId: payload.staff_id ?? null,
            procedureId: payload.procedure_id ?? null,
            bookingDate: payload.booking_date,
            notes: payload.notes ?? null,
        });
        return NextResponse.json({ success: true, data: result }, { status: 201 });
    } catch (error) {
        return handlePatientError(error, 'Failed to create booking');
    }
}

export async function patchPatientBooking(request: Request, patientId: string, bookingId: string) {
    try {
        const body = await request.json();
        const payload = updatePatientBookingSchema.parse(body);
        const result = await updatePatientBookingInService({
            patientId,
            bookingId,
            status: payload.status,
            notes: payload.notes ?? null,
        });

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handlePatientError(error, 'Failed to update booking');
    }
}

export async function sendPatientEmail(request: Request, patientId: string, sentBy: number) {
    try {
        const body = await request.json();
        const payload = sendPatientEmailSchema.parse(body);
        await sendPatientEmailInService({
            patientId,
            sentBy,
            subject: payload.subject,
            message: payload.message,
        });

        return NextResponse.json({ success: true, message: 'Email logged (integration pending)' });
    } catch (error) {
        return handlePatientError(error, 'Failed to send email');
    }
}

export async function sendPatientSms(request: Request, patientId: string, sentBy: number) {
    try {
        const body = await request.json();
        const payload = sendPatientSmsSchema.parse(body);
        await sendPatientSmsInService({
            patientId,
            sentBy,
            message: payload.message,
        });

        return NextResponse.json({ success: true, message: 'SMS logged (integration pending)' });
    } catch (error) {
        return handlePatientError(error, 'Failed to send SMS');
    }
}
