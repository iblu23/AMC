import {
    countPatients,
    deletePatient,
    findPatientBookingById,
    findPatientBookingWithRelations,
    findPatientByEmail,
    findPatientByEmailExcludingId,
    findPatientById,
    findPatientCommunicationById,
    insertPatient,
    insertPatientBooking,
    insertPatientCommunication,
    listPatientBookings,
    listPatientCommunications,
    listPatients,
    updatePatient,
    updatePatientBooking,
} from '@/server/repositories/patient.repository';

export class PatientDomainError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = 'PatientDomainError';
        this.statusCode = statusCode;
    }
}

function normalizeMedicalHistory(
    value: string | Record<string, unknown> | null | undefined
): string | null {
    if (value === undefined || value === null) return null;
    if (typeof value === 'string') return value;
    return JSON.stringify(value);
}

function parseMedicalHistoryFromDb<T extends Record<string, unknown>>(patient: T): T {
    if (typeof patient.medical_history === 'string') {
        try {
            return {
                ...patient,
                medical_history: JSON.parse(patient.medical_history),
            } as T;
        } catch {
            return patient;
        }
    }
    return patient;
}

export async function listPatientsInService(input: {
    search?: string;
    activeOnly: boolean;
    page: number;
    limit: number;
}) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (input.activeOnly) {
        conditions.push('is_active = 1');
    }

    if (input.search) {
        conditions.push(
            `(first_name ILIKE $${paramIdx} OR last_name ILIKE $${paramIdx} OR email ILIKE $${paramIdx} OR phone ILIKE $${paramIdx})`
        );
        params.push(`%${input.search}%`);
        paramIdx += 1;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (input.page - 1) * input.limit;

    const [patients, total] = await Promise.all([
        listPatients(whereClause, params, input.limit, offset),
        countPatients(whereClause, params),
    ]);

    return {
        patients,
        pagination: {
            page: input.page,
            limit: input.limit,
            total,
            totalPages: Math.ceil(total / input.limit),
        },
    };
}

export async function createPatientInService(input: {
    first_name: string;
    last_name: string;
    email?: string | null;
    phone?: string | null;
    date_of_birth?: string | null;
    pesel?: string | null;
    address?: string | null;
    medical_history?: string | Record<string, unknown> | null;
    notes?: string | null;
}) {
    if (input.email) {
        const existing = await findPatientByEmail(input.email);
        if (existing) {
            throw new PatientDomainError('A patient with this email already exists', 400);
        }
    }

    const created = await insertPatient({
        first_name: input.first_name,
        last_name: input.last_name,
        email: input.email ?? null,
        phone: input.phone ?? null,
        date_of_birth: input.date_of_birth ?? null,
        pesel: input.pesel ?? null,
        address: input.address ?? null,
        medical_history: normalizeMedicalHistory(input.medical_history),
        notes: input.notes ?? null,
    });

    return created;
}

export async function getPatientInService(patientId: string) {
    const patient = await findPatientById(patientId);
    if (!patient) {
        throw new PatientDomainError('Patient not found', 404);
    }
    return parseMedicalHistoryFromDb(patient as Record<string, unknown>);
}

export async function updatePatientInService(
    patientId: string,
    input: {
        first_name?: string;
        last_name?: string;
        email?: string | null;
        phone?: string | null;
        date_of_birth?: string | null;
        pesel?: string | null;
        address?: string | null;
        medical_history?: string | Record<string, unknown> | null;
        notes?: string | null;
        is_active?: boolean;
    }
) {
    const existing = (await findPatientById(patientId)) as Record<string, unknown> | null;
    if (!existing) {
        throw new PatientDomainError('Patient not found', 404);
    }

    if (input.email && input.email !== existing.email) {
        const collision = await findPatientByEmailExcludingId(input.email, patientId);
        if (collision) {
            throw new PatientDomainError('A patient with this email already exists', 400);
        }
    }

    const nextMedicalHistory =
        input.medical_history !== undefined
            ? normalizeMedicalHistory(input.medical_history)
            : (existing.medical_history as string | null);

    await updatePatient({
        patientId,
        first_name: input.first_name ?? String(existing.first_name ?? ''),
        last_name: input.last_name ?? String(existing.last_name ?? ''),
        email:
            input.email !== undefined
                ? input.email
                : ((existing.email as string | null | undefined) ?? null),
        phone:
            input.phone !== undefined
                ? input.phone
                : ((existing.phone as string | null | undefined) ?? null),
        date_of_birth:
            input.date_of_birth !== undefined
                ? input.date_of_birth
                : ((existing.date_of_birth as string | null | undefined) ?? null),
        pesel:
            input.pesel !== undefined
                ? input.pesel
                : ((existing.pesel as string | null | undefined) ?? null),
        address:
            input.address !== undefined
                ? input.address
                : ((existing.address as string | null | undefined) ?? null),
        medical_history: nextMedicalHistory,
        notes:
            input.notes !== undefined
                ? input.notes
                : ((existing.notes as string | null | undefined) ?? null),
        is_active:
            input.is_active !== undefined
                ? input.is_active
                    ? 1
                    : 0
                : Number(existing.is_active ?? 1),
    });

    return getPatientInService(patientId);
}

export async function deletePatientInService(patientId: string) {
    const existing = await findPatientById(patientId);
    if (!existing) {
        throw new PatientDomainError('Patient not found', 404);
    }
    await deletePatient(patientId);
}

export async function listPatientCommunicationsInService(patientId: string) {
    const existing = await findPatientById(patientId);
    if (!existing) {
        throw new PatientDomainError('Patient not found', 404);
    }
    return listPatientCommunications(patientId);
}

export async function addPatientCommunicationInService(input: {
    patientId: string;
    type: string;
    subject?: string | null;
    content: string;
    sentBy: number;
}) {
    const existing = await findPatientById(input.patientId);
    if (!existing) {
        throw new PatientDomainError('Patient not found', 404);
    }

    const communicationId = await insertPatientCommunication({
        patientId: input.patientId,
        type: input.type,
        subject: input.subject ?? null,
        content: input.content,
        sentBy: input.sentBy,
    });

    if (!communicationId) {
        throw new PatientDomainError('Failed to add communication', 500);
    }

    return findPatientCommunicationById(communicationId);
}

export async function listPatientBookingsInService(patientId: string) {
    const existing = await findPatientById(patientId);
    if (!existing) {
        throw new PatientDomainError('Patient not found', 404);
    }
    return listPatientBookings(patientId);
}

export async function addPatientBookingInService(input: {
    patientId: string;
    staffId?: number | null;
    procedureId?: number | null;
    bookingDate: string;
    notes?: string | null;
}) {
    const existing = await findPatientById(input.patientId);
    if (!existing) {
        throw new PatientDomainError('Patient not found', 404);
    }

    const bookingId = await insertPatientBooking({
        patientId: input.patientId,
        staffId: input.staffId ?? null,
        procedureId: input.procedureId ?? null,
        bookingDate: input.bookingDate,
        notes: input.notes ?? null,
    });

    if (!bookingId) {
        throw new PatientDomainError('Failed to create booking', 500);
    }

    return findPatientBookingWithRelations(bookingId);
}

export async function updatePatientBookingInService(input: {
    patientId: string;
    bookingId: string;
    status?: string;
    notes?: string | null;
}) {
    const existing = (await findPatientBookingById(input.patientId, input.bookingId)) as Record<
        string,
        unknown
    > | null;

    if (!existing) {
        throw new PatientDomainError('Booking not found', 404);
    }

    await updatePatientBooking({
        bookingId: input.bookingId,
        status: input.status ?? String(existing.status ?? 'pending'),
        notes: input.notes ?? (existing.notes as string | null | undefined) ?? null,
    });

    return findPatientBookingById(input.patientId, input.bookingId);
}

export async function sendPatientEmailInService(input: {
    patientId: string;
    sentBy: number;
    subject?: string;
    message: string;
}) {
    const patient = (await findPatientById(input.patientId)) as Record<string, unknown> | null;
    if (!patient) {
        throw new PatientDomainError('Patient not found', 404);
    }
    if (!patient.email) {
        throw new PatientDomainError('Patient has no email address', 400);
    }

    await insertPatientCommunication({
        patientId: input.patientId,
        type: 'email',
        subject: input.subject ?? 'No subject',
        content: input.message,
        sentBy: input.sentBy,
    });
}

export async function sendPatientSmsInService(input: {
    patientId: string;
    sentBy: number;
    message: string;
}) {
    const patient = (await findPatientById(input.patientId)) as Record<string, unknown> | null;
    if (!patient) {
        throw new PatientDomainError('Patient not found', 404);
    }
    if (!patient.phone) {
        throw new PatientDomainError('Patient has no phone number', 400);
    }

    await insertPatientCommunication({
        patientId: input.patientId,
        type: 'sms',
        subject: null,
        content: input.message,
        sentBy: input.sentBy,
    });
}
