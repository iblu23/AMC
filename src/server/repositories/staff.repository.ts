import { db } from '@/db/drizzle';
import {
    bookings,
    contentTranslations,
    news,
    profilesMedia,
    staff,
    staffBlockedTimes,
    staffCalendar,
    staffProcedures,
} from '@/db/schema';
import { and, asc, eq, inArray, ne, or, sql } from 'drizzle-orm';

const staffSelect = {
    id: staff.id,
    name: staff.name,
    title: staff.title,
    specialization: staff.specialization,
    specialties: staff.specialties,
    top_skills: staff.topSkills,
    achievements: staff.achievements,
    patient_style: staff.patientStyle,
    groups_clubs: staff.groupsClubs,
    best_procedures: staff.bestProcedures,
    total_surgeries: staff.totalSurgeries,
    happy_patients_percent: staff.happyPatientsPercent,
    bio: staff.bio,
    image_url: staff.imageUrl,
    email: staff.email,
    phone: staff.phone,
    is_active: staff.isActive,
    is_doctor: staff.isDoctor,
    consultation_status: staff.consultationStatus,
    consultation_duration_minutes: staff.consultationDurationMinutes,
    order_index: staff.orderIndex,
    slug: staff.slug,
    seo_title: staff.seoTitle,
    seo_description: staff.seoDescription,
    seo_keywords: staff.seoKeywords,
    canonical_url: staff.canonicalUrl,
    og_title: staff.ogTitle,
    og_description: staff.ogDescription,
    og_image_url: staff.ogImageUrl,
    og_image_alt: staff.ogImageAlt,
    image_alt: staff.imageAlt,
    seo_score: staff.seoScore,
    seo_data: staff.seoData,
    created_at: staff.createdAt,
    updated_at: staff.updatedAt,
};

const staffCalendarSelect = {
    id: staffCalendar.id,
    staff_id: staffCalendar.staffId,
    day_of_week: staffCalendar.dayOfWeek,
    start_time: staffCalendar.startTime,
    end_time: staffCalendar.endTime,
    is_recurring: staffCalendar.isRecurring,
    created_at: sql<string>`${staffCalendar.createdAt}::text`.as('created_at'),
};

const staffBlockedTimeSelect = {
    id: staffBlockedTimes.id,
    staff_id: staffBlockedTimes.staffId,
    start_datetime: sql<string>`${staffBlockedTimes.startDatetime}::text`.as('start_datetime'),
    end_datetime: sql<string>`${staffBlockedTimes.endDatetime}::text`.as('end_datetime'),
    reason: staffBlockedTimes.reason,
    created_at: sql<string>`${staffBlockedTimes.createdAt}::text`.as('created_at'),
};

export async function listStaff(activeOnly: boolean) {
    return activeOnly
        ? db
              .select(staffSelect)
              .from(staff)
              .where(eq(staff.isActive, 1))
              .orderBy(asc(staff.orderIndex), asc(staff.name))
        : db.select(staffSelect).from(staff).orderBy(asc(staff.orderIndex), asc(staff.name));
}

export async function listStaffTranslationsForMany(lang: string, ids: number[]) {
    if (ids.length === 0) return [];

    return db
        .select({
            entity_id: contentTranslations.entityId,
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'staff'),
                eq(contentTranslations.lang, lang),
                inArray(contentTranslations.entityId, ids)
            )
        );
}

export async function listStaffTranslationsForOne(lang: string, staffId: number) {
    return db
        .select({
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'staff'),
                eq(contentTranslations.lang, lang),
                eq(contentTranslations.entityId, staffId)
            )
        );
}

export async function listProfilePhotosForStaff(staffIds: number[]) {
    if (staffIds.length === 0) return [];
    return db
        .select({
            entity_id: profilesMedia.entityId,
            url: profilesMedia.url,
        })
        .from(profilesMedia)
        .where(
            and(
                eq(profilesMedia.entityType, 'staff'),
                eq(profilesMedia.mediaType, 'profile'),
                inArray(profilesMedia.entityId, staffIds)
            )
        )
        .orderBy(asc(profilesMedia.orderIndex));
}

export async function getProfilePhotoForStaff(staffId: number) {
    const rows = await db
        .select({ url: profilesMedia.url })
        .from(profilesMedia)
        .where(
            and(
                eq(profilesMedia.entityType, 'staff'),
                eq(profilesMedia.mediaType, 'profile'),
                eq(profilesMedia.entityId, staffId)
            )
        )
        .orderBy(asc(profilesMedia.orderIndex))
        .limit(1);
    return rows[0]?.url ?? null;
}

export async function findStaffById(staffId: number) {
    const rows = await db.select(staffSelect).from(staff).where(eq(staff.id, staffId)).limit(1);
    return rows[0] ?? null;
}

export async function findStaffBySlug(slug: string) {
    const rows = await db.select(staffSelect).from(staff).where(eq(staff.slug, slug)).limit(1);
    return rows[0] ?? null;
}

export async function createStaff(input: {
    name: string;
    title: string;
    specialization: string | null;
    specialties: string | null;
    top_skills: string | null;
    achievements: string | null;
    patient_style: string | null;
    groups_clubs: string | null;
    best_procedures: string | null;
    total_surgeries: number | null;
    happy_patients_percent: number | null;
    bio: string | null;
    image_url: string | null;
    email: string | null;
    phone: string | null;
    order_index: number;
    is_doctor?: number;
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
    const rows = await db
        .insert(staff)
        .values({
            name: input.name,
            title: input.title,
            specialization: input.specialization,
            specialties: input.specialties,
            topSkills: input.top_skills,
            achievements: input.achievements,
            patientStyle: input.patient_style,
            groupsClubs: input.groups_clubs,
            bestProcedures: input.best_procedures,
            totalSurgeries: input.total_surgeries,
            happyPatientsPercent: input.happy_patients_percent,
            bio: input.bio,
            imageUrl: input.image_url,
            email: input.email,
            phone: input.phone,
            orderIndex: input.order_index,
            isDoctor: input.is_doctor ?? 0,
            slug: input.slug ?? null,
            seoTitle: input.seo_title ?? null,
            seoDescription: input.seo_description ?? null,
            seoKeywords: input.seo_keywords ?? null,
            canonicalUrl: input.canonical_url ?? null,
            ogTitle: input.og_title ?? null,
            ogDescription: input.og_description ?? null,
            ogImageUrl: input.og_image_url ?? null,
            ogImageAlt: input.og_image_alt ?? null,
            imageAlt: input.image_alt ?? null,
            seoScore: input.seo_score ?? 0,
            seoData: input.seo_data ?? null,
        })
        .returning(staffSelect);

    return rows[0] ?? null;
}

export async function getNextStaffOrderIndex() {
    const rows = await db
        .select({ next: sql<number>`COALESCE(MAX(${staff.orderIndex}), -1) + 1`.as('next') })
        .from(staff)
        .limit(1);

    return Number(rows[0]?.next ?? 0);
}

export async function updateStaff(input: {
    staffId: number;
    name: string;
    title: string;
    specialization: string | null;
    specialties: string | null;
    top_skills: string | null;
    achievements: string | null;
    patient_style: string | null;
    groups_clubs: string | null;
    best_procedures: string | null;
    total_surgeries: number | null;
    happy_patients_percent: number | null;
    bio: string | null;
    image_url: string | null;
    email: string | null;
    phone: string | null;
    order_index: number;
    is_active: number;
    is_doctor?: number;
    consultation_status: string;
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
    await db
        .update(staff)
        .set({
            name: input.name,
            title: input.title,
            specialization: input.specialization,
            specialties: input.specialties,
            topSkills: input.top_skills,
            achievements: input.achievements,
            patientStyle: input.patient_style,
            groupsClubs: input.groups_clubs,
            bestProcedures: input.best_procedures,
            totalSurgeries: input.total_surgeries,
            happyPatientsPercent: input.happy_patients_percent,
            bio: input.bio,
            imageUrl: input.image_url,
            email: input.email,
            phone: input.phone,
            orderIndex: input.order_index,
            isActive: input.is_active,
            isDoctor: input.is_doctor,
            consultationStatus: input.consultation_status,
            slug: input.slug,
            seoTitle: input.seo_title,
            seoDescription: input.seo_description,
            seoKeywords: input.seo_keywords,
            canonicalUrl: input.canonical_url,
            ogTitle: input.og_title,
            ogDescription: input.og_description,
            ogImageUrl: input.og_image_url,
            ogImageAlt: input.og_image_alt,
            imageAlt: input.image_alt,
            seoScore: input.seo_score,
            seoData: input.seo_data ?? null,
            updatedAt: new Date(),
        })
        .where(eq(staff.id, input.staffId));
}

export async function deleteStaffDependencies(staffId: number) {
    await db
        .delete(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'staff'),
                eq(contentTranslations.entityId, staffId)
            )
        );
    await db
        .delete(profilesMedia)
        .where(and(eq(profilesMedia.entityType, 'staff'), eq(profilesMedia.entityId, staffId)));
    await db.delete(staffCalendar).where(eq(staffCalendar.staffId, staffId));
    await db.delete(staffBlockedTimes).where(eq(staffBlockedTimes.staffId, staffId));
    await db.delete(staffProcedures).where(eq(staffProcedures.staffId, staffId));
    await db.update(news).set({ authorId: null }).where(eq(news.authorId, staffId));
}

export async function deleteStaff(staffId: number) {
    await db.delete(staff).where(eq(staff.id, staffId));
}

export async function reorderStaff(order: number[]) {
    for (let index = 0; index < order.length; index += 1) {
        await db
            .update(staff)
            .set({ orderIndex: index, updatedAt: new Date() })
            .where(eq(staff.id, order[index]));
    }
}

export async function listAvailableStaff(options?: { doctorsOnly?: boolean }) {
    return db
        .select(staffSelect)
        .from(staff)
        .where(
            options?.doctorsOnly
                ? and(
                      eq(staff.isActive, 1),
                      eq(staff.consultationStatus, 'available'),
                      eq(staff.isDoctor, 1)
                  )
                : and(eq(staff.isActive, 1), eq(staff.consultationStatus, 'available'))
        )
        .orderBy(asc(staff.orderIndex), asc(staff.name));
}

export async function listCalendarForDay(staffId: number, dayOfWeek: number, time?: string) {
    return db
        .select(staffCalendarSelect)
        .from(staffCalendar)
        .where(
            time
                ? and(
                      eq(staffCalendar.staffId, staffId),
                      eq(staffCalendar.dayOfWeek, dayOfWeek),
                      sql`${staffCalendar.startTime} <= ${time}`,
                      sql`${staffCalendar.endTime} > ${time}`
                  )
                : and(eq(staffCalendar.staffId, staffId), eq(staffCalendar.dayOfWeek, dayOfWeek))
        );
}

export async function hasBlockedAt(staffId: number, dateTime: string) {
    const rows = await db
        .select({ id: staffBlockedTimes.id })
        .from(staffBlockedTimes)
        .where(
            and(
                eq(staffBlockedTimes.staffId, staffId),
                sql`${staffBlockedTimes.startDatetime} <= ${dateTime}::timestamp`,
                sql`${staffBlockedTimes.endDatetime} > ${dateTime}::timestamp`
            )
        )
        .limit(1);
    return Boolean(rows[0]);
}

export async function hasBookingAt(staffId: number, date: string, time: string) {
    const rows = await db
        .select({ id: bookings.id })
        .from(bookings)
        .where(
            and(
                eq(bookings.staffId, staffId),
                eq(bookings.bookingDate, date),
                eq(bookings.bookingTime, time),
                ne(bookings.status, 'cancelled')
            )
        )
        .limit(1);
    return Boolean(rows[0]);
}

export async function listDistinctCalendarDays(staffId: number) {
    return db
        .selectDistinct({ day_of_week: staffCalendar.dayOfWeek })
        .from(staffCalendar)
        .where(eq(staffCalendar.staffId, staffId));
}

export async function listBlockedInRange(
    staffId: number,
    startDateTime: string,
    endDateTime: string
) {
    return db
        .select({ id: staffBlockedTimes.id })
        .from(staffBlockedTimes)
        .where(
            and(
                eq(staffBlockedTimes.staffId, staffId),
                sql`${staffBlockedTimes.startDatetime} <= ${endDateTime}::timestamp`,
                sql`${staffBlockedTimes.endDatetime} >= ${startDateTime}::timestamp`
            )
        );
}

export async function listCalendarByDay(staffId: number, dayOfWeek: number) {
    return db
        .select(staffCalendarSelect)
        .from(staffCalendar)
        .where(and(eq(staffCalendar.staffId, staffId), eq(staffCalendar.dayOfWeek, dayOfWeek)))
        .orderBy(asc(staffCalendar.startTime));
}

export async function listBlockedForDate(staffId: number, dateStart: string, dateEnd: string) {
    return db
        .select(staffBlockedTimeSelect)
        .from(staffBlockedTimes)
        .where(
            and(
                eq(staffBlockedTimes.staffId, staffId),
                sql`${staffBlockedTimes.startDatetime} <= ${dateEnd}::timestamp`,
                sql`${staffBlockedTimes.endDatetime} >= ${dateStart}::timestamp`
            )
        );
}

export async function listBookingsForDate(staffId: number, date: string) {
    return db
        .select({
            booking_time: bookings.bookingTime,
            duration_minutes: bookings.durationMinutes,
        })
        .from(bookings)
        .where(
            and(
                eq(bookings.staffId, staffId),
                eq(bookings.bookingDate, date),
                ne(bookings.status, 'cancelled')
            )
        );
}

export async function listWeeklySchedule(staffId: number) {
    return db
        .select(staffCalendarSelect)
        .from(staffCalendar)
        .where(eq(staffCalendar.staffId, staffId))
        .orderBy(asc(staffCalendar.dayOfWeek), asc(staffCalendar.startTime));
}

export async function listBlockedTimes(staffId: number) {
    return db
        .select(staffBlockedTimeSelect)
        .from(staffBlockedTimes)
        .where(eq(staffBlockedTimes.staffId, staffId))
        .orderBy(asc(staffBlockedTimes.startDatetime));
}

export async function listBlockedTimesInCalendarRange(
    staffId: number,
    startDate: string,
    endDate: string
) {
    return db
        .select(staffBlockedTimeSelect)
        .from(staffBlockedTimes)
        .where(
            and(
                eq(staffBlockedTimes.staffId, staffId),
                or(
                    sql`(${staffBlockedTimes.startDatetime} >= ${startDate}::timestamp AND ${staffBlockedTimes.startDatetime} <= ${endDate}::timestamp)`,
                    sql`(${staffBlockedTimes.endDatetime} >= ${startDate}::timestamp AND ${staffBlockedTimes.endDatetime} <= ${endDate}::timestamp)`,
                    sql`(${staffBlockedTimes.startDatetime} <= ${startDate}::timestamp AND ${staffBlockedTimes.endDatetime} >= ${endDate}::timestamp)`
                )
            )
        )
        .orderBy(asc(staffBlockedTimes.startDatetime));
}

export async function insertBlockedTime(input: {
    staffId: number;
    startDatetime: string;
    endDatetime: string;
    reason: string | null;
}) {
    const rows = await db
        .insert(staffBlockedTimes)
        .values({
            staffId: input.staffId,
            startDatetime: sql`${input.startDatetime}::timestamp`,
            endDatetime: sql`${input.endDatetime}::timestamp`,
            reason: input.reason,
        })
        .returning(staffBlockedTimeSelect);
    return rows[0] ?? null;
}

export async function findBlockedTimeById(staffId: number, blockedTimeId: number) {
    const rows = await db
        .select(staffBlockedTimeSelect)
        .from(staffBlockedTimes)
        .where(and(eq(staffBlockedTimes.id, blockedTimeId), eq(staffBlockedTimes.staffId, staffId)))
        .limit(1);
    return rows[0] ?? null;
}

export async function deleteBlockedTime(blockedTimeId: number) {
    await db.delete(staffBlockedTimes).where(eq(staffBlockedTimes.id, blockedTimeId));
}

export async function updateStaffConsultationStatus(staffId: number, status: string) {
    await db
        .update(staff)
        .set({ consultationStatus: status, updatedAt: new Date() })
        .where(eq(staff.id, staffId));
}

export async function updateStaffConsultationDuration(staffId: number, duration: number) {
    await db
        .update(staff)
        .set({ consultationDurationMinutes: duration, updatedAt: new Date() })
        .where(eq(staff.id, staffId));
}

export async function clearStaffCalendar(staffId: number) {
    await db.delete(staffCalendar).where(eq(staffCalendar.staffId, staffId));
}

export async function insertStaffCalendarSlot(input: {
    staffId: number;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    isRecurring: number;
}) {
    await db.insert(staffCalendar).values({
        staffId: input.staffId,
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        isRecurring: input.isRecurring,
    });
}
