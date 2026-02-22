import { z } from 'zod';

export const listPatientsQuerySchema = z.object({
    search: z.string().trim().optional(),
    active_only: z.enum(['true', 'false']).optional().default('true'),
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().positive().max(200).optional().default(50),
});

const nullableString = z.string().trim().optional().nullable();

export const createPatientSchema = z.object({
    first_name: z.string().trim().min(1),
    last_name: z.string().trim().min(1),
    email: z.string().trim().email().optional().nullable(),
    phone: nullableString,
    date_of_birth: nullableString,
    pesel: nullableString,
    address: nullableString,
    medical_history: z
        .union([z.string(), z.record(z.string(), z.unknown())])
        .optional()
        .nullable(),
    notes: nullableString,
});

export const updatePatientSchema = createPatientSchema
    .extend({
        is_active: z.boolean().optional(),
    })
    .partial();

export const addCommunicationSchema = z.object({
    type: z.enum(['email', 'sms', 'call', 'note']),
    subject: nullableString,
    content: z.string().trim().min(1),
});

export const addPatientBookingSchema = z.object({
    staff_id: z.coerce.number().int().positive().optional().nullable(),
    procedure_id: z.coerce.number().int().positive().optional().nullable(),
    booking_date: z.string().trim().min(1),
    notes: nullableString,
});

export const updatePatientBookingSchema = z.object({
    status: z.string().trim().optional(),
    notes: nullableString,
});

export const sendPatientEmailSchema = z.object({
    subject: z.string().trim().optional(),
    message: z.string().trim().min(1),
});

export const sendPatientSmsSchema = z.object({
    message: z.string().trim().min(1),
});
