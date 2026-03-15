import { z } from 'zod';
import {
    isoDateSchema,
    sanitizeMultilineText,
    sanitizePlainText,
    time24HourSchema,
} from './security';

const PHONE_REGEX = /^[+0-9()\-\s]{7,25}$/;
const BOOKING_REFERENCE_REGEX = /^AMC-[A-Z0-9]+-[A-Z0-9]+$/;
const VALID_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'] as const;

function isDateInAllowedRange(dateValue: string): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const date = new Date(`${dateValue}T00:00:00`);
    if (Number.isNaN(date.getTime())) return false;
    if (date < today) return false;

    const maxDate = new Date(today);
    maxDate.setFullYear(maxDate.getFullYear() + 2);
    return date <= maxDate;
}

export const createBookingInputSchema = z.object({
    service_id: z.coerce.number().int().positive(),
    staff_id: z.coerce.number().int().positive().optional().nullable(),
    customer_name: z
        .string()
        .trim()
        .min(2, 'Customer name is required')
        .max(120, 'Customer name is too long')
        .transform((value) => sanitizePlainText(value, 120)),
    customer_email: z.string().trim().toLowerCase().email('Customer email is invalid').max(254),
    customer_phone: z
        .string()
        .trim()
        .min(7, 'Customer phone is required')
        .max(25, 'Customer phone is too long')
        .regex(PHONE_REGEX, 'Customer phone format is invalid'),
    booking_date: isoDateSchema.refine(
        (value) => isDateInAllowedRange(value),
        'Booking date must be today or later and within 2 years'
    ),
    booking_time: time24HourSchema,
    notes: z
        .string()
        .max(2000, 'Notes are too long')
        .transform((value) => sanitizeMultilineText(value, 2000))
        .optional(),
});

export const bookingIdParamSchema = z.object({
    id: z
        .string()
        .trim()
        .min(1)
        .max(64)
        .refine(
            (value) => /^\d+$/.test(value) || BOOKING_REFERENCE_REGEX.test(value),
            'Booking identifier is invalid'
        ),
});

export const bookingDeleteBodySchema = z
    .object({
        email: z.string().trim().toLowerCase().email('Email format is invalid').optional(),
    })
    .partial();

export const bookingStatusUpdateSchema = z.object({
    status: z.enum(VALID_STATUSES, { message: 'Invalid booking status' }),
});

export const availableSlotsQuerySchema = z.object({
    date: isoDateSchema,
    service_id: z.coerce.number().int().positive().optional(),
    staff_id: z.coerce.number().int().positive().optional(),
});

export const consultationBookingSchema = z.object({
    customer_name: z
        .string()
        .trim()
        .min(2, 'Customer name is required')
        .max(120, 'Customer name is too long')
        .transform((value) => sanitizePlainText(value, 120)),
    customer_email: z.string().trim().toLowerCase().email('Customer email is invalid').max(254),
    customer_phone: z
        .string()
        .trim()
        .min(7, 'Customer phone is required')
        .max(25, 'Customer phone is too long')
        .regex(PHONE_REGEX, 'Customer phone format is invalid'),
    booking_date: isoDateSchema.refine(
        (value) => isDateInAllowedRange(value),
        'Booking date must be today or later and within 2 years'
    ),
    booking_time: time24HourSchema,
    notes: z
        .string()
        .max(2000, 'Notes are too long')
        .transform((value) => sanitizeMultilineText(value, 2000))
        .optional(),
    staff_id: z.coerce.number().int().positive().optional().nullable(),
});

export const bookingBulkDeleteSchema = z.object({
    ids: z
        .array(z.coerce.number().int().positive())
        .min(1, 'At least one booking id is required')
        .max(200, 'Too many booking ids in one request'),
    password: z.string().min(8, 'Admin password is required').max(128),
});

export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;
export type ConsultationBookingInput = z.infer<typeof consultationBookingSchema>;
