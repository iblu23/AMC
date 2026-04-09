import {
    clearStaffCalendar,
    createStaff,
    deleteBlockedTime,
    deleteStaff,
    deleteStaffDependencies,
    findBlockedTimeById,
    findStaffById,
    findStaffBySlug,
    getNextStaffOrderIndex,
    getProfilePhotoForStaff,
    hasBlockedAt,
    hasBookingAt,
    insertBlockedTime,
    insertStaffCalendarSlot,
    listAvailableStaff,
    listBlockedForDate,
    listBlockedInRange,
    listBlockedTimes,
    listBlockedTimesInCalendarRange,
    listBookingsForDate,
    listCalendarByDay,
    listCalendarForDay,
    listDistinctCalendarDays,
    listProfilePhotosForStaff,
    listStaff,
    listStaffTranslationsForMany,
    listStaffTranslationsForOne,
    listWeeklySchedule,
    reorderStaff,
    updateStaff,
    updateStaffConsultationDuration,
    updateStaffConsultationStatus,
} from '@/server/repositories/staff.repository';
import { generateSeoSlug } from '@/lib/staffSeo';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export class StaffDomainError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = 'StaffDomainError';
        this.statusCode = statusCode;
    }
}

function toBool(input: unknown, fallback: boolean): boolean {
    if (typeof input === 'boolean') return input;
    if (typeof input === 'number') return input !== 0;
    if (typeof input === 'string') {
        const normalized = input.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1') return true;
        if (normalized === 'false' || normalized === '0') return false;
    }
    return fallback;
}

function normalizeSlug(value?: string | null): string | null {
    if (!value) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    return trimmed
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

function buildStaffCanonicalUrl(slug: string): string {
    return `/zespol/${slug}`;
}

function normalizeImageUrl(value?: string | null): string | null {
    const normalized = resolveMediaUrl(value ?? '');
    return normalized || null;
}

async function ensureUniqueStaffSlug(baseSlug: string, excludeStaffId?: number): Promise<string> {
    let candidate = baseSlug;
    let suffix = 2;

    for (;;) {
        const existing = (await findStaffBySlug(candidate)) as Record<string, unknown> | null;

        if (!existing || (excludeStaffId !== undefined && Number(existing.id) === excludeStaffId)) {
            return candidate;
        }

        candidate = `${baseSlug}-${suffix}`;
        suffix += 1;
    }
}

export async function listStaffInService(input: { activeOnly: boolean; lang?: string }) {
    const rows = await listStaff(input.activeOnly);

    if (rows.length > 0) {
        // Enrich image_url from profilesMedia for staff without a direct image_url
        const ids = rows.map((row) => Number(row.id));
        const missingImageIds = rows.filter((row) => !row.image_url).map((row) => Number(row.id));

        if (missingImageIds.length > 0) {
            const profilePhotos = await listProfilePhotosForStaff(missingImageIds);
            const photoMap = new Map<number, string>();
            for (const photo of profilePhotos) {
                // First profile photo per staff member wins
                if (!photoMap.has(photo.entity_id)) {
                    photoMap.set(photo.entity_id, photo.url);
                }
            }
            for (const row of rows) {
                if (!row.image_url && photoMap.has(Number(row.id))) {
                    (row as Record<string, unknown>).image_url = photoMap.get(Number(row.id));
                }
            }
        }

        if (input.lang && input.lang !== 'pl') {
            const translations = await listStaffTranslationsForMany(input.lang, ids);

            const map = new Map<string, Map<string, string>>();
            for (const translation of translations) {
                const entityId = String(translation.entity_id);
                if (!map.has(entityId)) {
                    map.set(entityId, new Map());
                }
                map.get(entityId)?.set(String(translation.field_name), String(translation.value));
            }

            for (const row of rows) {
                const fields = map.get(String(row.id));
                if (!fields) continue;
                for (const [field, value] of fields) {
                    if (value) {
                        (row as Record<string, unknown>)[field] = value;
                    }
                }
            }
        }
    }

    return rows;
}

export async function createStaffInService(payload: {
    name: string;
    title: string;
    specialization?: string | null;
    specialties?: string | null;
    top_skills?: string | null;
    achievements?: string | null;
    patient_style?: string | null;
    groups_clubs?: string | null;
    best_procedures?: string | null;
    total_surgeries?: number | null;
    happy_patients_percent?: number | null;
    bio?: string | null;
    image_url?: string | null;
    email?: string | null;
    phone?: string | null;
    order_index?: number;
    is_doctor?: unknown;
    slug?: string | null;
    seo_title?: string | null;
    seo_description?: string | null;
    seo_keywords?: string | null;
    canonical_url?: string | null;
    og_title?: string | null;
    og_description?: string | null;
    og_image_url?: string | null;
    og_image_alt?: string | null;
    image_alt?: string | null;
    seo_score?: number | null;
    seo_data?: unknown;
}) {
    const resolvedOrderIndex =
        payload.order_index !== undefined ? payload.order_index : await getNextStaffOrderIndex();

    const seedSlug = normalizeSlug(payload.slug) ?? generateSeoSlug(payload.name);
    const uniqueSlug = seedSlug ? await ensureUniqueStaffSlug(seedSlug) : null;
    const canonicalUrl = payload.canonical_url?.trim()
        ? payload.canonical_url
        : uniqueSlug
          ? buildStaffCanonicalUrl(uniqueSlug)
          : null;

    return createStaff({
        name: payload.name,
        title: payload.title,
        specialization: payload.specialization ?? null,
        specialties: payload.specialties ?? null,
        top_skills: payload.top_skills ?? null,
        achievements: payload.achievements ?? null,
        patient_style: payload.patient_style ?? null,
        groups_clubs: payload.groups_clubs ?? null,
        best_procedures: payload.best_procedures ?? null,
        total_surgeries: payload.total_surgeries ?? null,
        happy_patients_percent: payload.happy_patients_percent ?? null,
        bio: payload.bio ?? null,
        image_url: normalizeImageUrl(payload.image_url),
        email: payload.email ?? null,
        phone: payload.phone ?? null,
        order_index: resolvedOrderIndex,
        is_doctor: toBool(payload.is_doctor, false) ? 1 : 0,
        slug: uniqueSlug,
        seo_title: payload.seo_title ?? null,
        seo_description: payload.seo_description ?? null,
        seo_keywords: payload.seo_keywords ?? null,
        canonical_url: canonicalUrl,
        og_title: payload.og_title ?? null,
        og_description: payload.og_description ?? null,
        og_image_url: payload.og_image_url ?? null,
        og_image_alt: payload.og_image_alt ?? null,
        image_alt: payload.image_alt ?? null,
        seo_score: payload.seo_score ?? null,
        seo_data: payload.seo_data ?? null,
    });
}

export async function getStaffByIdInService(staffId: number, lang?: string) {
    const staff = (await findStaffById(staffId)) as Record<string, unknown> | null;
    if (!staff) {
        throw new StaffDomainError('Staff member not found', 404);
    }

    // Enrich image_url from profilesMedia if missing
    if (!staff.image_url) {
        const profilePhotoUrl = await getProfilePhotoForStaff(staffId);
        if (profilePhotoUrl) {
            staff.image_url = profilePhotoUrl;
        }
    }

    if (lang && lang !== 'pl') {
        const translations = await listStaffTranslationsForOne(lang, staffId);
        if (translations.length > 0) {
            const translated: Record<string, string> = {};
            for (const translation of translations) {
                if (translation.value) {
                    translated[translation.field_name] = translation.value;
                }
            }
            return { ...staff, ...translated };
        }
    }

    return staff;
}

export async function updateStaffInService(
    staffId: number,
    payload: {
        name?: string;
        title?: string;
        specialization?: string | null;
        specialties?: string | null;
        top_skills?: string | null;
        achievements?: string | null;
        patient_style?: string | null;
        groups_clubs?: string | null;
        best_procedures?: string | null;
        total_surgeries?: number | null;
        happy_patients_percent?: number | null;
        bio?: string | null;
        image_url?: string | null;
        email?: string | null;
        phone?: string | null;
        order_index?: number;
        is_active?: unknown;
        is_doctor?: unknown;
        consultation_status?: string;
        slug?: string | null;
        seo_title?: string | null;
        seo_description?: string | null;
        seo_keywords?: string | null;
        canonical_url?: string | null;
        og_title?: string | null;
        og_description?: string | null;
        og_image_url?: string | null;
        og_image_alt?: string | null;
        image_alt?: string | null;
        seo_score?: number | null;
        seo_data?: unknown;
    }
) {
    const existing = (await findStaffById(staffId)) as Record<string, unknown> | null;
    if (!existing) {
        throw new StaffDomainError('Staff member not found', 404);
    }

    const resolveStr = (key: string) =>
        payload[key as keyof typeof payload] !== undefined
            ? (payload[key as keyof typeof payload] as string | null)
            : ((existing[key] as string | null | undefined) ?? null);

    const requestedSlug =
        payload.slug !== undefined
            ? normalizeSlug(payload.slug)
            : normalizeSlug((existing.slug as string | null | undefined) ?? null);

    const slugSeed = requestedSlug ?? generateSeoSlug(payload.name ?? String(existing.name ?? ''));
    const finalSlug = slugSeed ? await ensureUniqueStaffSlug(slugSeed, staffId) : null;

    const canonicalUrl =
        payload.canonical_url !== undefined
            ? payload.canonical_url?.trim()
                ? payload.canonical_url
                : finalSlug
                  ? buildStaffCanonicalUrl(finalSlug)
                  : null
            : ((existing.canonical_url as string | null | undefined) ??
              (finalSlug ? buildStaffCanonicalUrl(finalSlug) : null));

    await updateStaff({
        staffId,
        name: payload.name ?? String(existing.name ?? ''),
        title: payload.title ?? String(existing.title ?? ''),
        specialization: resolveStr('specialization'),
        specialties: resolveStr('specialties'),
        top_skills: resolveStr('top_skills'),
        achievements: resolveStr('achievements'),
        patient_style: resolveStr('patient_style'),
        groups_clubs: resolveStr('groups_clubs'),
        best_procedures: resolveStr('best_procedures'),
        total_surgeries:
            payload.total_surgeries !== undefined
                ? payload.total_surgeries
                : ((existing.total_surgeries as number | null | undefined) ?? null),
        happy_patients_percent:
            payload.happy_patients_percent !== undefined
                ? payload.happy_patients_percent
                : ((existing.happy_patients_percent as number | null | undefined) ?? null),
        bio: resolveStr('bio'),
        image_url: normalizeImageUrl(resolveStr('image_url')),
        email: resolveStr('email'),
        phone: resolveStr('phone'),
        order_index:
            payload.order_index !== undefined
                ? payload.order_index
                : Number(existing.order_index ?? 0),
        is_active:
            payload.is_active !== undefined
                ? toBool(payload.is_active, true)
                    ? 1
                    : 0
                : Number(existing.is_active ?? 1),
        is_doctor:
            payload.is_doctor !== undefined
                ? toBool(payload.is_doctor, false)
                    ? 1
                    : 0
                : Number(existing.is_doctor ?? 0),
        consultation_status:
            payload.consultation_status !== undefined
                ? payload.consultation_status
                : String(existing.consultation_status ?? 'available'),
        slug: finalSlug,
        seo_title: resolveStr('seo_title'),
        seo_description: resolveStr('seo_description'),
        seo_keywords: resolveStr('seo_keywords'),
        canonical_url: canonicalUrl,
        og_title: resolveStr('og_title'),
        og_description: resolveStr('og_description'),
        og_image_url: resolveStr('og_image_url'),
        og_image_alt: resolveStr('og_image_alt'),
        image_alt: resolveStr('image_alt'),
        seo_score:
            payload.seo_score !== undefined
                ? payload.seo_score
                : ((existing.seo_score as number | null | undefined) ?? null),
        seo_data: payload.seo_data !== undefined ? payload.seo_data : (existing.seo_data ?? null),
    });

    return findStaffById(staffId);
}

export async function deleteStaffInService(staffId: number) {
    const existing = await findStaffById(staffId);
    if (!existing) {
        throw new StaffDomainError('Staff member not found', 404);
    }

    await deleteStaffDependencies(staffId);
    await deleteStaff(staffId);
}

export async function reorderStaffInService(order: number[]) {
    await reorderStaff(order);
}

export async function listAvailableStaffInService(options?: { doctorsOnly?: boolean }) {
    return listAvailableStaff({ doctorsOnly: options?.doctorsOnly });
}

export async function listAvailableStaffAtInService(input: { date: string; time?: string }) {
    const requestedDate = new Date(input.date);
    const jsDay = requestedDate.getDay();
    const dayOfWeek = jsDay === 0 ? 7 : jsDay;

    const candidates = await listAvailableStaff();
    const available: unknown[] = [];

    for (const staff of candidates) {
        const staffId = Number((staff as Record<string, unknown>).id);
        const calendarSlots = await listCalendarForDay(staffId, dayOfWeek, input.time);
        if (calendarSlots.length === 0) continue;

        if (input.time) {
            const dateTime = `${input.date} ${input.time}:00`;
            const blocked = await hasBlockedAt(staffId, dateTime);
            if (blocked) continue;

            const booked = await hasBookingAt(staffId, input.date, input.time);
            if (booked) continue;
        }

        available.push(staff);
    }

    return available;
}

export async function listAvailableDatesInService(
    staffId: number,
    startDate?: string,
    endDate?: string
) {
    const staff = (await findStaffById(staffId)) as Record<string, unknown> | null;
    if (!staff) {
        throw new StaffDomainError('Staff member not found', 404);
    }

    if (staff.consultation_status !== 'available') {
        return { data: [], message: 'Staff member is not available for consultations' };
    }

    const weekly = await listDistinctCalendarDays(staffId);
    if (weekly.length === 0) {
        return { data: [], message: 'No weekly schedule configured' };
    }

    const daysOfWeek = new Set(
        weekly.map((row: Record<string, unknown>) => Number(row.day_of_week))
    );
    const start = startDate ? new Date(startDate) : new Date();
    const end = endDate ? new Date(endDate) : new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);

    const availableDates: string[] = [];
    const cursor = new Date(start);
    while (cursor <= end) {
        const jsDay = cursor.getDay();
        const dayOfWeek = jsDay === 0 ? 7 : jsDay;

        if (daysOfWeek.has(dayOfWeek)) {
            const dateStr = cursor.toISOString().split('T')[0];
            const blocked = await listBlockedInRange(
                staffId,
                `${dateStr} 00:00:00`,
                `${dateStr} 23:59:59`
            );
            if (!blocked[0]) {
                availableDates.push(dateStr);
            }
        }
        cursor.setDate(cursor.getDate() + 1);
    }

    return { data: availableDates };
}

export async function listAvailableSlotsInService(staffId: number, date: string) {
    const staff = (await findStaffById(staffId)) as Record<string, unknown> | null;
    if (!staff) {
        throw new StaffDomainError('Staff member not found', 404);
    }

    if (staff.consultation_status !== 'available') {
        return { data: [], message: 'Staff member is not available for consultations' };
    }

    const requestedDate = new Date(date);
    const jsDay = requestedDate.getDay();
    const dayOfWeek = jsDay === 0 ? 7 : jsDay;

    const calendarSlots = await listCalendarByDay(staffId, dayOfWeek);
    if (calendarSlots.length === 0) {
        return { data: [], message: 'No availability for this day' };
    }

    const blockedTimes = await listBlockedForDate(staffId, `${date} 00:00:00`, `${date} 23:59:59`);
    const bookings = await listBookingsForDate(staffId, date);

    const duration = Number(staff.consultation_duration_minutes ?? 30);
    const availableSlots: Array<{ time: string; end_time: string; available: boolean }> = [];

    for (const slot of calendarSlots) {
        const start = String(slot.start_time);
        const end = String(slot.end_time);
        const [sH, sM] = start.split(':').map(Number);
        const [eH, eM] = end.split(':').map(Number);

        let currentTime = sH * 60 + sM;
        const endTime = eH * 60 + eM;

        while (currentTime + duration <= endTime) {
            const slotStart = `${String(Math.floor(currentTime / 60)).padStart(2, '0')}:${String(
                currentTime % 60
            ).padStart(2, '0')}`;
            const slotEndMin = currentTime + duration;
            const slotEnd = `${String(Math.floor(slotEndMin / 60)).padStart(2, '0')}:${String(
                slotEndMin % 60
            ).padStart(2, '0')}`;

            const slotDateTime = `${date} ${slotStart}:00`;
            const slotEndDateTime = `${date} ${slotEnd}:00`;

            const isBlocked = blockedTimes.some(
                (blocked: Record<string, unknown>) =>
                    String(blocked.start_datetime) <= slotEndDateTime &&
                    String(blocked.end_datetime) >= slotDateTime
            );

            const hasConflict = bookings.some((booking: Record<string, unknown>) => {
                const bookingTime = String(booking.booking_time);
                const [bH, bM] = bookingTime.split(':').map(Number);
                const bookingStart = bH * 60 + bM;
                const bookingEnd = bookingStart + Number(booking.duration_minutes ?? 0);
                return currentTime < bookingEnd && slotEndMin > bookingStart;
            });

            if (!isBlocked && !hasConflict) {
                availableSlots.push({ time: slotStart, end_time: slotEnd, available: true });
            }

            currentTime += duration;
        }
    }

    return { data: availableSlots };
}

export async function getStaffCalendarInService(
    staffId: number,
    startDate?: string,
    endDate?: string
) {
    const staff = (await findStaffById(staffId)) as Record<string, unknown> | null;
    if (!staff) {
        throw new StaffDomainError('Staff member not found', 404);
    }

    const weeklySchedule = await listWeeklySchedule(staffId);
    const blockedTimes =
        startDate && endDate
            ? await listBlockedTimesInCalendarRange(staffId, startDate, endDate)
            : await listBlockedTimes(staffId);

    return {
        staff_id: staffId,
        consultation_status: staff.consultation_status,
        consultation_duration_minutes: Number(staff.consultation_duration_minutes ?? 30),
        weekly_schedule: weeklySchedule,
        blocked_times: blockedTimes,
    };
}

export async function addBlockedTimeInService(input: {
    staffId: number;
    startDatetime: string;
    endDatetime: string;
    reason?: string | null;
}) {
    const staff = await findStaffById(input.staffId);
    if (!staff) {
        throw new StaffDomainError('Staff member not found', 404);
    }

    if (new Date(input.endDatetime) <= new Date(input.startDatetime)) {
        throw new StaffDomainError('End datetime must be after start datetime', 400);
    }

    return insertBlockedTime({
        staffId: input.staffId,
        startDatetime: input.startDatetime,
        endDatetime: input.endDatetime,
        reason: input.reason ?? null,
    });
}

export async function removeBlockedTimeInService(staffId: number, blockedTimeId: number) {
    const blocked = await findBlockedTimeById(staffId, blockedTimeId);
    if (!blocked) {
        throw new StaffDomainError('Blocked time not found', 404);
    }
    await deleteBlockedTime(blockedTimeId);
}

export async function updateConsultationStatusInService(staffId: number, status: string) {
    const staff = await findStaffById(staffId);
    if (!staff) {
        throw new StaffDomainError('Staff member not found', 404);
    }
    await updateStaffConsultationStatus(staffId, status);
    return findStaffById(staffId);
}

export async function updateCalendarAvailabilityInService(input: {
    staffId: number;
    weeklySchedule?: Array<{
        day_of_week: number;
        start_time: string;
        end_time: string;
        is_recurring?: boolean;
    }>;
    consultationDurationMinutes?: number;
}) {
    const staff = (await findStaffById(input.staffId)) as Record<string, unknown> | null;
    if (!staff) {
        throw new StaffDomainError('Staff member not found', 404);
    }

    if (input.consultationDurationMinutes !== undefined) {
        const validDurations = [15, 30, 45, 60, 90, 120];
        if (!validDurations.includes(input.consultationDurationMinutes)) {
            throw new StaffDomainError(
                'Invalid consultation duration. Must be 15, 30, 45, 60, 90, or 120 minutes',
                400
            );
        }
        await updateStaffConsultationDuration(input.staffId, input.consultationDurationMinutes);
    }

    if (input.weeklySchedule) {
        await clearStaffCalendar(input.staffId);
        for (const slot of input.weeklySchedule) {
            await insertStaffCalendarSlot({
                staffId: input.staffId,
                dayOfWeek: slot.day_of_week,
                startTime: slot.start_time,
                endTime: slot.end_time,
                isRecurring: slot.is_recurring === false ? 0 : 1,
            });
        }
    }

    const updatedSchedule = await listWeeklySchedule(input.staffId);
    const updatedStaff = (await findStaffById(input.staffId)) as Record<string, unknown>;

    return {
        staff_id: input.staffId,
        consultation_status: updatedStaff.consultation_status,
        consultation_duration_minutes: Number(updatedStaff.consultation_duration_minutes ?? 30),
        weekly_schedule: updatedSchedule,
    };
}
