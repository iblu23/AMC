import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import {
    addBlockedTimeInService,
    createStaffInService,
    deleteStaffInService,
    getStaffByIdInService,
    getStaffCalendarInService,
    listAvailableDatesInService,
    listAvailableSlotsInService,
    listAvailableStaffAtInService,
    listAvailableStaffInService,
    listStaffInService,
    removeBlockedTimeInService,
    reorderStaffInService,
    StaffDomainError,
    updateCalendarAvailabilityInService,
    updateConsultationStatusInService,
    updateStaffInService,
} from '@/server/services/staffService';
import {
    availableAtQuerySchema,
    blockTimeSchema,
    calendarAvailabilitySchema,
    listStaffQuerySchema,
    reorderStaffSchema,
    staffPayloadSchema,
    updateConsultationStatusSchema,
} from '@/server/validators/staff';
import { invalidateStaffContent } from '@/lib/cache/invalidation';
import { apiCache, buildCacheKey, CACHE_PREFIX, CACHE_TTL } from '@/lib/cache/memory';

function handleStaffError(error: unknown, fallbackMessage: string): NextResponse {
    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    if (error instanceof StaffDomainError) {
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

function parseSeoDataFromForm(form: FormData): unknown {
    const raw = form.get('seo_data');
    if (raw === null) return undefined;

    const normalized = String(raw).trim();
    if (!normalized) return null;

    try {
        return JSON.parse(normalized);
    } catch {
        throw new ZodError([
            {
                code: 'custom',
                path: ['seo_data'],
                message: 'Invalid seo_data JSON',
            },
        ]);
    }
}

export async function listStaff(request: Request) {
    try {
        const url = new URL(request.url);
        const parsed = listStaffQuerySchema.parse({
            active_only: url.searchParams.get('active_only') ?? undefined,
            lang: url.searchParams.get('lang') ?? undefined,
        });

        const cacheKey = buildCacheKey(CACHE_PREFIX.STAFF, {
            active_only: parsed.active_only,
            lang: parsed.lang,
        });

        const cached = apiCache.get<{ success: true; data: unknown }>(cacheKey);
        if (cached) {
            return NextResponse.json(cached);
        }

        const result = await listStaffInService({
            activeOnly: parsed.active_only !== 'false',
            lang: parsed.lang,
        });

        const body = { success: true as const, data: result };
        apiCache.set(cacheKey, body, CACHE_TTL.STAFF_LIST);
        return NextResponse.json(body);
    } catch (error) {
        return handleStaffError(error, 'Failed to fetch staff');
    }
}

export async function createStaff(request: Request) {
    try {
        const contentType = request.headers.get('content-type') ?? '';

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const parsedSeoData = parseSeoDataFromForm(form);

            const payload = staffPayloadSchema.parse({
                name: String(form.get('name') ?? ''),
                title: String(form.get('title') ?? ''),
                specialization: String(form.get('specialization') ?? '') || null,
                specialties: String(form.get('specialties') ?? '') || null,
                top_skills: String(form.get('top_skills') ?? '') || null,
                achievements: String(form.get('achievements') ?? '') || null,
                patient_style: String(form.get('patient_style') ?? '') || null,
                groups_clubs: String(form.get('groups_clubs') ?? '') || null,
                best_procedures: String(form.get('best_procedures') ?? '') || null,
                total_surgeries: String(form.get('total_surgeries') ?? '') || null,
                happy_patients_percent: String(form.get('happy_patients_percent') ?? '') || null,
                bio: String(form.get('bio') ?? '') || null,
                image_url: String(form.get('image_url') ?? '') || null,
                email: String(form.get('email') ?? '') || null,
                phone: String(form.get('phone') ?? '') || null,
                order_index: String(form.get('order_index') ?? '0'),
                is_doctor: String(form.get('is_doctor') ?? '0'),
                slug: String(form.get('slug') ?? '') || null,
                seo_title: String(form.get('seo_title') ?? '') || null,
                seo_description: String(form.get('seo_description') ?? '') || null,
                seo_keywords: String(form.get('seo_keywords') ?? '') || null,
                canonical_url: String(form.get('canonical_url') ?? '') || null,
                og_title: String(form.get('og_title') ?? '') || null,
                og_description: String(form.get('og_description') ?? '') || null,
                og_image_url: String(form.get('og_image_url') ?? '') || null,
                og_image_alt: String(form.get('og_image_alt') ?? '') || null,
                image_alt: String(form.get('image_alt') ?? '') || null,
                seo_score: String(form.get('seo_score') ?? '') || null,
                seo_data: parsedSeoData,
            });

            const result = await createStaffInService(payload);
            invalidateStaffContent();
            return NextResponse.json({ success: true, data: result }, { status: 201 });
        }

        const body = await request.json();
        const payload = staffPayloadSchema.parse(body);
        const result = await createStaffInService(payload);
        invalidateStaffContent();
        return NextResponse.json({ success: true, data: result }, { status: 201 });
    } catch (error) {
        return handleStaffError(error, 'Failed to create staff member');
    }
}

export async function getStaffById(request: Request, staffId: number) {
    try {
        const url = new URL(request.url);
        const result = await getStaffByIdInService(
            staffId,
            url.searchParams.get('lang') ?? undefined
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleStaffError(error, 'Failed to fetch staff member');
    }
}

export async function updateStaff(request: Request, staffId: number) {
    try {
        const contentType = request.headers.get('content-type') ?? '';

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const parsedSeoData = parseSeoDataFromForm(form);
            const optionalValue = (key: string) => {
                const value = form.get(key);
                if (value === null) return undefined;
                const normalized = String(value).trim();
                return normalized === '' ? undefined : normalized;
            };

            const payload = staffPayloadSchema.partial().parse({
                name: form.get('name') ?? undefined,
                title: form.get('title') ?? undefined,
                specialization: optionalValue('specialization'),
                specialties: optionalValue('specialties'),
                top_skills: optionalValue('top_skills'),
                achievements: optionalValue('achievements'),
                patient_style: optionalValue('patient_style'),
                groups_clubs: optionalValue('groups_clubs'),
                best_procedures: optionalValue('best_procedures'),
                total_surgeries: optionalValue('total_surgeries'),
                happy_patients_percent: optionalValue('happy_patients_percent'),
                bio: optionalValue('bio'),
                image_url: optionalValue('image_url'),
                email: optionalValue('email'),
                phone: optionalValue('phone'),
                order_index: form.get('order_index') ?? undefined,
                is_active: form.get('is_active') ?? undefined,
                is_doctor: form.get('is_doctor') ?? undefined,
                consultation_status: form.get('consultation_status') ?? undefined,
                slug: optionalValue('slug'),
                seo_title: optionalValue('seo_title'),
                seo_description: optionalValue('seo_description'),
                seo_keywords: optionalValue('seo_keywords'),
                canonical_url: optionalValue('canonical_url'),
                og_title: optionalValue('og_title'),
                og_description: optionalValue('og_description'),
                og_image_url: optionalValue('og_image_url'),
                og_image_alt: optionalValue('og_image_alt'),
                image_alt: optionalValue('image_alt'),
                seo_score: optionalValue('seo_score'),
                seo_data: parsedSeoData,
            });

            const result = await updateStaffInService(staffId, payload);
            invalidateStaffContent();
            return NextResponse.json({ success: true, data: result });
        }

        const body = await request.json();
        const payload = staffPayloadSchema.partial().parse(body);
        const result = await updateStaffInService(staffId, payload);
        invalidateStaffContent();
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleStaffError(error, 'Failed to update staff member');
    }
}

export async function removeStaff(staffId: number) {
    try {
        await deleteStaffInService(staffId);
        invalidateStaffContent();
        return NextResponse.json({
            success: true,
            data: { message: 'Staff member deleted successfully' },
        });
    } catch (error) {
        return handleStaffError(error, 'Failed to delete staff member');
    }
}

export async function reorderStaff(request: Request) {
    try {
        const body = await request.json();
        const payload = reorderStaffSchema.parse(body);
        await reorderStaffInService(payload.order);
        invalidateStaffContent();
        return NextResponse.json({
            success: true,
            data: { message: 'Staff order updated successfully' },
        });
    } catch (error) {
        return handleStaffError(error, 'Failed to reorder staff');
    }
}

export async function listAvailableStaff(request?: Request) {
    try {
        const doctorsOnly = request
            ? new URL(request.url).searchParams.get('doctors_only') === 'true'
            : false;
        const result = await listAvailableStaffInService({ doctorsOnly });
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleStaffError(error, 'Failed to fetch available staff');
    }
}

export async function listAvailableStaffAt(request: Request) {
    try {
        const url = new URL(request.url);
        const query = availableAtQuerySchema.parse({
            date: url.searchParams.get('date') ?? '',
            time: url.searchParams.get('time') ?? undefined,
        });
        const result = await listAvailableStaffAtInService({ date: query.date, time: query.time });
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleStaffError(error, 'Failed to fetch available staff');
    }
}

export async function listAvailableDates(request: Request, staffId: number) {
    try {
        const url = new URL(request.url);
        const result = await listAvailableDatesInService(
            staffId,
            url.searchParams.get('start_date') ?? undefined,
            url.searchParams.get('end_date') ?? undefined
        );
        return NextResponse.json({
            success: true,
            data: result.data,
            ...(result.message ? { message: result.message } : {}),
        });
    } catch (error) {
        return handleStaffError(error, 'Failed to fetch available dates');
    }
}

export async function listAvailableSlots(request: Request, staffId: number) {
    try {
        const url = new URL(request.url);
        const date = url.searchParams.get('date');
        if (!date) {
            return NextResponse.json(
                { success: false, error: 'Date is required' },
                { status: 400 }
            );
        }

        const result = await listAvailableSlotsInService(staffId, date);
        return NextResponse.json({
            success: true,
            data: result.data,
            ...(result.message ? { message: result.message } : {}),
        });
    } catch (error) {
        return handleStaffError(error, 'Failed to fetch available slots');
    }
}

export async function getStaffCalendar(request: Request, staffId: number) {
    try {
        const url = new URL(request.url);
        const result = await getStaffCalendarInService(
            staffId,
            url.searchParams.get('start_date') ?? undefined,
            url.searchParams.get('end_date') ?? undefined
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleStaffError(error, 'Failed to fetch staff calendar');
    }
}

export async function addBlockedTime(request: Request, staffId: number) {
    try {
        const body = await request.json();
        const payload = blockTimeSchema.parse(body);
        const result = await addBlockedTimeInService({
            staffId,
            startDatetime: payload.start_datetime,
            endDatetime: payload.end_datetime,
            reason: payload.reason ?? null,
        });
        return NextResponse.json({ success: true, data: result }, { status: 201 });
    } catch (error) {
        return handleStaffError(error, 'Failed to add blocked time');
    }
}

export async function removeBlockedTime(staffId: number, blockedTimeId: number) {
    try {
        await removeBlockedTimeInService(staffId, blockedTimeId);
        return NextResponse.json({
            success: true,
            data: { message: 'Blocked time deleted successfully' },
        });
    } catch (error) {
        return handleStaffError(error, 'Failed to delete blocked time');
    }
}

export async function updateConsultationStatus(request: Request, staffId: number) {
    try {
        const body = await request.json();
        const payload = updateConsultationStatusSchema.parse(body);
        const result = await updateConsultationStatusInService(
            staffId,
            payload.consultation_status
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleStaffError(error, 'Failed to update consultation status');
    }
}

export async function updateCalendarAvailability(request: Request, staffId: number) {
    try {
        const body = await request.json();
        const payload = calendarAvailabilitySchema.parse(body);
        const result = await updateCalendarAvailabilityInService({
            staffId,
            weeklySchedule: payload.weekly_schedule,
            consultationDurationMinutes: payload.consultation_duration_minutes,
        });
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleStaffError(error, 'Failed to update staff calendar');
    }
}
