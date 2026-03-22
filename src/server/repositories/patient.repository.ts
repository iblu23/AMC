import { and, asc, count, desc, eq, leftJoin, ne, sql } from 'drizzle-orm';
import {
    adminUsers,
    patientBookings,
    patientCommunications,
    patients,
    procedures,
    staff,
} from '@/db/schema';
import { db } from '@/db/drizzle';

type PatientListFilters = {
    activeOnly: boolean;
};

const patientSelectFields = {
    id: patients.id,
    first_name: patients.firstName,
    last_name: patients.lastName,
    email: patients.email,
    phone: patients.phone,
    date_of_birth: patients.dateOfBirth,
    pesel: patients.pesel,
    address: patients.address,
    medical_history: patients.medicalHistory,
    notes: patients.notes,
    is_active: patients.isActive,
    is_deleted: patients.isDeleted,
    deleted_at: patients.deletedAt,
    retention_until: patients.retentionUntil,
    created_at: patients.createdAt,
    updated_at: patients.updatedAt,
};

const patientBookingSelectFields = {
    id: patientBookings.id,
    patient_id: patientBookings.patientId,
    staff_id: patientBookings.staffId,
    procedure_id: patientBookings.procedureId,
    booking_date: patientBookings.bookingDate,
    status: patientBookings.status,
    notes: patientBookings.notes,
    created_at: patientBookings.createdAt,
    updated_at: patientBookings.updatedAt,
};

const patientCommunicationSelectFields = {
    id: patientCommunications.id,
    patient_id: patientCommunications.patientId,
    type: patientCommunications.type,
    subject: patientCommunications.subject,
    content: patientCommunications.content,
    sent_by: patientCommunications.sentBy,
    sent_at: patientCommunications.sentAt,
    created_at: patientCommunications.createdAt,
};

function toPositiveInteger(value: string | number): number | null {
    const numericValue = typeof value === 'number' ? value : Number(value);
    if (!Number.isInteger(numericValue) || numericValue <= 0) {
        return null;
    }
    return numericValue;
}

function buildPatientFilters(filters: PatientListFilters) {
    const clauses = [eq(patients.isDeleted, 0)];
    if (filters.activeOnly) {
        clauses.push(eq(patients.isActive, 1));
    }

    return clauses.length === 1 ? clauses[0] : and(...clauses);
}

export async function listPatients(filters: PatientListFilters, limit: number, offset: number) {
    return db
        .select(patientSelectFields)
        .from(patients)
        .where(buildPatientFilters(filters))
        .orderBy(asc(patients.lastName), asc(patients.firstName))
        .limit(limit)
        .offset(offset);
}

export async function countPatients(filters: PatientListFilters) {
    const rows = await db
        .select({ total: count() })
        .from(patients)
        .where(buildPatientFilters(filters));

    return Number(rows[0]?.total ?? 0);
}

export async function listPatientsForFiltering(filters: PatientListFilters) {
    return db
        .select(patientSelectFields)
        .from(patients)
        .where(buildPatientFilters(filters))
        .orderBy(asc(patients.lastName), asc(patients.firstName));
}

export async function listPatientEmailRecords() {
    return db
        .select({ id: patients.id, email: patients.email })
        .from(patients)
        .where(eq(patients.isDeleted, 0));
}

export async function findPatientById(patientId: string | number) {
    const normalizedPatientId = toPositiveInteger(patientId);
    if (normalizedPatientId === null) {
        return null;
    }

    const rows = await db
        .select(patientSelectFields)
        .from(patients)
        .where(and(eq(patients.id, normalizedPatientId), eq(patients.isDeleted, 0)))
        .limit(1);

    return rows[0] ?? null;
}

export async function findPatientByEmail(email: string) {
    const rows = await db
        .select({ id: patients.id })
        .from(patients)
        .where(and(eq(patients.email, email), eq(patients.isDeleted, 0)))
        .limit(1);

    return rows[0] ?? null;
}

export async function findPatientByEmailExcludingId(email: string, patientId: string | number) {
    const normalizedPatientId = toPositiveInteger(patientId);
    if (normalizedPatientId === null) {
        return null;
    }

    const rows = await db
        .select({ id: patients.id })
        .from(patients)
        .where(
            and(
                eq(patients.email, email),
                ne(patients.id, normalizedPatientId),
                eq(patients.isDeleted, 0)
            )
        )
        .limit(1);

    return rows[0] ?? null;
}

export async function insertPatient(input: {
    first_name: string;
    last_name: string;
    email: string | null;
    phone: string | null;
    date_of_birth: string | null;
    pesel: string | null;
    address: string | null;
    medical_history: string | null;
    notes: string | null;
}) {
    const rows = await db
        .insert(patients)
        .values({
            firstName: input.first_name,
            lastName: input.last_name,
            email: input.email,
            phone: input.phone,
            dateOfBirth: input.date_of_birth,
            pesel: input.pesel,
            address: input.address,
            medicalHistory: input.medical_history,
            notes: input.notes,
        })
        .returning(patientSelectFields);

    return rows[0] ?? null;
}

export async function updatePatient(input: {
    patientId: string | number;
    first_name: string;
    last_name: string;
    email: string | null;
    phone: string | null;
    date_of_birth: string | null;
    pesel: string | null;
    address: string | null;
    medical_history: string | null;
    notes: string | null;
    is_active: number;
}) {
    const normalizedPatientId = toPositiveInteger(input.patientId);
    if (normalizedPatientId === null) {
        return;
    }

    await db
        .update(patients)
        .set({
            firstName: input.first_name,
            lastName: input.last_name,
            email: input.email,
            phone: input.phone,
            dateOfBirth: input.date_of_birth,
            pesel: input.pesel,
            address: input.address,
            medicalHistory: input.medical_history,
            notes: input.notes,
            isActive: input.is_active,
            updatedAt: new Date(),
        })
        .where(eq(patients.id, normalizedPatientId));
}

export async function deletePatient(patientId: string | number) {
    const normalizedPatientId = toPositiveInteger(patientId);
    if (normalizedPatientId === null) {
        return;
    }

    await db
        .update(patients)
        .set({
            isDeleted: 1,
            deletedAt: new Date(),
            retentionUntil: sql`COALESCE(${patients.retentionUntil}, CURRENT_TIMESTAMP + INTERVAL '20 years')`,
            isActive: 0,
            updatedAt: new Date(),
        })
        .where(and(eq(patients.id, normalizedPatientId), eq(patients.isDeleted, 0)));
}

export async function listPatientCommunications(patientId: string | number) {
    const normalizedPatientId = toPositiveInteger(patientId);
    if (normalizedPatientId === null) {
        return [];
    }

    return db
        .select({
            ...patientCommunicationSelectFields,
            sent_by_name: adminUsers.name,
        })
        .from(patientCommunications)
        .leftJoin(adminUsers, eq(patientCommunications.sentBy, adminUsers.id))
        .where(eq(patientCommunications.patientId, normalizedPatientId))
        .orderBy(desc(patientCommunications.sentAt));
}

export async function insertPatientCommunication(input: {
    patientId: string | number;
    type: string;
    subject: string | null;
    content: string;
    sentBy: number;
}) {
    const normalizedPatientId = toPositiveInteger(input.patientId);
    if (normalizedPatientId === null) {
        return null;
    }

    const rows = await db
        .insert(patientCommunications)
        .values({
            patientId: normalizedPatientId,
            type: input.type,
            subject: input.subject,
            content: input.content,
            sentBy: input.sentBy,
        })
        .returning({ id: patientCommunications.id });

    return rows[0]?.id ?? null;
}

export async function findPatientCommunicationById(communicationId: number) {
    const rows = await db
        .select({
            ...patientCommunicationSelectFields,
            sent_by_name: adminUsers.name,
        })
        .from(patientCommunications)
        .leftJoin(adminUsers, eq(patientCommunications.sentBy, adminUsers.id))
        .where(eq(patientCommunications.id, communicationId))
        .limit(1);

    return rows[0] ?? null;
}

export async function listPatientBookings(patientId: string | number) {
    const normalizedPatientId = toPositiveInteger(patientId);
    if (normalizedPatientId === null) {
        return [];
    }

    return db
        .select({
            ...patientBookingSelectFields,
            staff_name: staff.name,
            staff_title: staff.title,
            procedure_name: procedures.name,
            procedure_category: procedures.category,
        })
        .from(patientBookings)
        .leftJoin(staff, eq(patientBookings.staffId, staff.id))
        .leftJoin(procedures, eq(patientBookings.procedureId, procedures.id))
        .where(eq(patientBookings.patientId, normalizedPatientId))
        .orderBy(desc(patientBookings.bookingDate));
}

export async function insertPatientBooking(input: {
    patientId: string | number;
    staffId: number | null;
    procedureId: number | null;
    bookingDate: string;
    notes: string | null;
}) {
    const normalizedPatientId = toPositiveInteger(input.patientId);
    if (normalizedPatientId === null) {
        return null;
    }

    const rows = await db
        .insert(patientBookings)
        .values({
            patientId: normalizedPatientId,
            staffId: input.staffId,
            procedureId: input.procedureId,
            bookingDate: input.bookingDate,
            notes: input.notes,
        })
        .returning({ id: patientBookings.id });

    return rows[0]?.id ?? null;
}

export async function findPatientBookingById(
    patientId: string | number,
    bookingId: string | number
) {
    const normalizedPatientId = toPositiveInteger(patientId);
    const normalizedBookingId = toPositiveInteger(bookingId);
    if (normalizedPatientId === null || normalizedBookingId === null) {
        return null;
    }

    const rows = await db
        .select(patientBookingSelectFields)
        .from(patientBookings)
        .where(
            and(
                eq(patientBookings.id, normalizedBookingId),
                eq(patientBookings.patientId, normalizedPatientId)
            )
        )
        .limit(1);

    return rows[0] ?? null;
}

export async function findPatientBookingWithRelations(bookingId: number) {
    const rows = await db
        .select({
            ...patientBookingSelectFields,
            staff_name: staff.name,
            staff_title: staff.title,
            procedure_name: procedures.name,
        })
        .from(patientBookings)
        .leftJoin(staff, eq(patientBookings.staffId, staff.id))
        .leftJoin(procedures, eq(patientBookings.procedureId, procedures.id))
        .where(eq(patientBookings.id, bookingId))
        .limit(1);

    return rows[0] ?? null;
}

export async function updatePatientBooking(input: {
    bookingId: string | number;
    status: string;
    notes: string | null;
}) {
    const normalizedBookingId = toPositiveInteger(input.bookingId);
    if (normalizedBookingId === null) {
        return;
    }

    await db
        .update(patientBookings)
        .set({
            status: input.status,
            notes: input.notes,
            updatedAt: new Date(),
        })
        .where(eq(patientBookings.id, normalizedBookingId));
}
