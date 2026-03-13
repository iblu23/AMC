import { z } from 'zod';

const nullableString = z.string().trim().optional().nullable();
const boolLikeSchema = z.union([z.boolean(), z.number(), z.string()]).transform((value) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === '1';
});

export const listStaffQuerySchema = z.object({
    active_only: z.enum(['true', 'false']).optional(),
    lang: z.string().trim().optional(),
});

export const staffPayloadSchema = z.object({
    name: z.string().trim().min(1),
    title: z.string().trim().min(1),
    specialization: nullableString,
    specialties: nullableString,
    top_skills: nullableString,
    achievements: nullableString,
    patient_style: nullableString,
    groups_clubs: nullableString,
    best_procedures: nullableString,
    total_surgeries: z.coerce.number().int().nonnegative().optional().nullable(),
    happy_patients_percent: z.coerce.number().int().min(0).max(100).optional().nullable(),
    bio: nullableString,
    image_url: nullableString,
    email: nullableString,
    phone: nullableString,
    order_index: z.coerce.number().int().optional().default(0),
    is_active: z.union([z.boolean(), z.number(), z.string()]).optional(),
    is_doctor: z.union([z.boolean(), z.number(), z.string()]).optional(),
    consultation_status: z.enum(['available', 'unavailable', 'by_appointment']).optional(),
    slug: nullableString,
    seo_title: nullableString,
    seo_description: nullableString,
    seo_keywords: nullableString,
    canonical_url: nullableString,
    og_title: nullableString,
    og_description: nullableString,
    og_image_url: nullableString,
    og_image_alt: nullableString,
    image_alt: nullableString,
    seo_score: z.coerce.number().int().min(0).max(100).optional().nullable(),
    seo_data: z.any().optional().nullable(),
});

export const reorderStaffSchema = z.object({
    order: z.array(z.coerce.number().int().positive()),
});

export const availableAtQuerySchema = z.object({
    date: z.string().trim().min(1),
    time: z.string().trim().optional(),
});

export const updateConsultationStatusSchema = z.object({
    consultation_status: z.enum(['available', 'unavailable', 'by_appointment']),
});

export const blockTimeSchema = z.object({
    start_datetime: z.string().trim().min(1),
    end_datetime: z.string().trim().min(1),
    reason: nullableString,
});

export const calendarAvailabilitySchema = z.object({
    weekly_schedule: z
        .array(
            z.object({
                day_of_week: z.coerce.number().int().min(1).max(7),
                start_time: z.string().trim().min(1),
                end_time: z.string().trim().min(1),
                is_recurring: boolLikeSchema.optional(),
            })
        )
        .optional(),
    consultation_duration_minutes: z.coerce.number().int().optional(),
});
