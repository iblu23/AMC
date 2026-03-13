import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';

let staffColumnsCache: Set<string> | null = null;

const STAFF_OPTIONAL_COLUMN_DEFINITIONS: Record<string, string> = {
    specialization: 'TEXT',
    specialties: 'TEXT',
    top_skills: 'TEXT',
    achievements: 'TEXT',
    patient_style: 'TEXT',
    groups_clubs: 'TEXT',
    best_procedures: 'TEXT',
    total_surgeries: 'INTEGER',
    happy_patients_percent: 'INTEGER',
    bio: 'TEXT',
    image_url: 'TEXT',
    email: 'TEXT',
    phone: 'TEXT',
    is_active: 'INTEGER DEFAULT 1 NOT NULL',
    is_doctor: 'INTEGER DEFAULT 0 NOT NULL',
    consultation_status: "TEXT DEFAULT 'available'",
    order_index: 'INTEGER DEFAULT 0 NOT NULL',
    updated_at: 'TIMESTAMP DEFAULT NOW() NOT NULL',
    slug: 'TEXT',
    seo_title: 'TEXT',
    seo_description: 'TEXT',
    seo_keywords: 'TEXT',
    canonical_url: 'TEXT',
    og_title: 'TEXT',
    og_description: 'TEXT',
    og_image_url: 'TEXT',
    og_image_alt: 'TEXT',
    image_alt: 'TEXT',
    seo_score: 'INTEGER DEFAULT 0',
    seo_data: 'JSONB',
};

async function getStaffColumns(forceRefresh = false): Promise<Set<string>> {
    if (staffColumnsCache && !forceRefresh) {
        return staffColumnsCache;
    }

    const { rows } = await query<{ column_name: string }>(
        `SELECT column_name
         FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'staff'`
    );

    staffColumnsCache = new Set(rows.map((row) => row.column_name));
    return staffColumnsCache;
}

async function ensureStaffOptionalColumns(columns: string[]) {
    const supportedMissingColumns = Array.from(new Set(columns)).filter(
        (column) => STAFF_OPTIONAL_COLUMN_DEFINITIONS[column]
    );

    if (supportedMissingColumns.length === 0) {
        return;
    }

    const alterClauses = supportedMissingColumns.map(
        (column) =>
            `ADD COLUMN IF NOT EXISTS ${column} ${STAFF_OPTIONAL_COLUMN_DEFINITIONS[column]}`
    );

    log.warn('Auto-adding missing staff profile columns', {
        route: 'staff.repository',
        table: 'staff',
        columns: supportedMissingColumns,
    });

    await query(`ALTER TABLE staff ${alterClauses.join(', ')}`);
}

export async function listStaff(activeOnly: boolean) {
    let sql = 'SELECT * FROM staff';
    if (activeOnly) sql += ' WHERE is_active = 1';
    sql += ' ORDER BY order_index ASC, name ASC';
    const { rows } = await query(sql);
    return rows;
}

export async function listStaffTranslationsForMany(lang: string, ids: number[]) {
    const { rows } = await query(
        `SELECT entity_id, field_name, value
         FROM content_translations
         WHERE entity_type = 'staff' AND lang = $1 AND entity_id = ANY($2)`,
        [lang, ids]
    );
    return rows;
}

export async function listStaffTranslationsForOne(lang: string, staffId: number) {
    const { rows } = await query<{ field_name: string; value: string }>(
        `SELECT field_name, value
         FROM content_translations
         WHERE entity_type = 'staff' AND lang = $1 AND entity_id = $2`,
        [lang, staffId]
    );
    return rows;
}

export async function findStaffById(staffId: number) {
    const { rows } = await query('SELECT * FROM staff WHERE id = $1', [staffId]);
    return rows[0] ?? null;
}

export async function findStaffBySlug(slug: string) {
    const { rows } = await query('SELECT * FROM staff WHERE slug = $1 LIMIT 1', [slug]);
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
    const { rows } = await query(
        `INSERT INTO staff
            (name, title, specialization, specialties, top_skills, achievements, patient_style, groups_clubs, best_procedures, total_surgeries, happy_patients_percent, bio, image_url, email, phone, order_index, is_doctor, slug, seo_title, seo_description, seo_keywords, canonical_url, og_title, og_description, og_image_url, og_image_alt, image_alt, seo_score, seo_data)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)
         RETURNING *`,
        [
            input.name,
            input.title,
            input.specialization,
            input.specialties,
            input.top_skills,
            input.achievements,
            input.patient_style,
            input.groups_clubs,
            input.best_procedures,
            input.total_surgeries,
            input.happy_patients_percent,
            input.bio,
            input.image_url,
            input.email,
            input.phone,
            input.order_index,
            input.is_doctor ?? 0,
            input.slug ?? null,
            input.seo_title ?? null,
            input.seo_description ?? null,
            input.seo_keywords ?? null,
            input.canonical_url ?? null,
            input.og_title ?? null,
            input.og_description ?? null,
            input.og_image_url ?? null,
            input.og_image_alt ?? null,
            input.image_alt ?? null,
            input.seo_score ?? 0,
            input.seo_data ? JSON.stringify(input.seo_data) : null,
        ]
    );
    return rows[0] ?? null;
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
    let staffColumns = await getStaffColumns();

    const incomingUpdates: Array<{ column: string; value: unknown }> = [
        { column: 'name', value: input.name },
        { column: 'title', value: input.title },
        { column: 'specialization', value: input.specialization },
        { column: 'specialties', value: input.specialties },
        { column: 'top_skills', value: input.top_skills },
        { column: 'achievements', value: input.achievements },
        { column: 'patient_style', value: input.patient_style },
        { column: 'groups_clubs', value: input.groups_clubs },
        { column: 'best_procedures', value: input.best_procedures },
        { column: 'total_surgeries', value: input.total_surgeries },
        { column: 'happy_patients_percent', value: input.happy_patients_percent },
        { column: 'bio', value: input.bio },
        { column: 'image_url', value: input.image_url },
        { column: 'email', value: input.email },
        { column: 'phone', value: input.phone },
        { column: 'order_index', value: input.order_index },
        { column: 'is_active', value: input.is_active },
        { column: 'is_doctor', value: input.is_doctor },
        { column: 'consultation_status', value: input.consultation_status },
        { column: 'slug', value: input.slug },
        { column: 'seo_title', value: input.seo_title },
        { column: 'seo_description', value: input.seo_description },
        { column: 'seo_keywords', value: input.seo_keywords },
        { column: 'canonical_url', value: input.canonical_url },
        { column: 'og_title', value: input.og_title },
        { column: 'og_description', value: input.og_description },
        { column: 'og_image_url', value: input.og_image_url },
        { column: 'og_image_alt', value: input.og_image_alt },
        { column: 'image_alt', value: input.image_alt },
        { column: 'seo_score', value: input.seo_score },
        { column: 'seo_data', value: input.seo_data ? JSON.stringify(input.seo_data) : null },
    ];

    const hasMeaningfulValue = (value: unknown) => {
        if (value === null || value === undefined) {
            return false;
        }

        if (typeof value === 'string') {
            return value.trim().length > 0;
        }

        return true;
    };

    const getMissingRequestedColumns = (columns: Set<string>) =>
        incomingUpdates
            .filter((entry) => hasMeaningfulValue(entry.value))
            .map((entry) => entry.column)
            .filter((column) => !columns.has(column));

    let missingRequestedColumns = getMissingRequestedColumns(staffColumns);

    if (missingRequestedColumns.length > 0) {
        await ensureStaffOptionalColumns(missingRequestedColumns);
        staffColumns = await getStaffColumns(true);
        missingRequestedColumns = getMissingRequestedColumns(staffColumns);
    }

    if (missingRequestedColumns.length > 0) {
        const missingList = Array.from(new Set(missingRequestedColumns)).join(', ');
        throw new Error(
            `Staff profile columns missing in database: ${missingList}. Run schema migration before updating staff.`
        );
    }

    const updateMap: Array<{ column: string; value: unknown }> = incomingUpdates.filter((entry) =>
        staffColumns.has(entry.column)
    );

    if (updateMap.length === 0) {
        return;
    }

    const values: unknown[] = [];
    const setClauses: string[] = [];

    for (const entry of updateMap) {
        values.push(entry.value);
        setClauses.push(`${entry.column} = $${values.length}`);
    }

    if (staffColumns.has('updated_at')) {
        setClauses.push('updated_at = CURRENT_TIMESTAMP');
    }

    values.push(input.staffId);
    await query(`UPDATE staff SET ${setClauses.join(', ')} WHERE id = $${values.length}`, values);
}

export async function deleteStaffDependencies(staffId: number) {
    await query("DELETE FROM content_translations WHERE entity_type = 'staff' AND entity_id = $1", [
        staffId,
    ]);
    await query("DELETE FROM profiles_media WHERE entity_type = 'staff' AND entity_id = $1", [
        staffId,
    ]);
    await query('DELETE FROM staff_calendar WHERE staff_id = $1', [staffId]);
    await query('DELETE FROM staff_blocked_times WHERE staff_id = $1', [staffId]);
    await query('DELETE FROM staff_procedures WHERE staff_id = $1', [staffId]);
    await query('UPDATE news SET author_id = NULL WHERE author_id = $1', [staffId]);
}

export async function deleteStaff(staffId: number) {
    await query('DELETE FROM staff WHERE id = $1', [staffId]);
}

export async function reorderStaff(order: number[]) {
    for (let index = 0; index < order.length; index += 1) {
        await query(
            'UPDATE staff SET order_index = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [index, order[index]]
        );
    }
}

export async function listAvailableStaff(options?: { doctorsOnly?: boolean }) {
    let sql = `SELECT * FROM staff
         WHERE is_active = 1 AND consultation_status = 'available'`;
    if (options?.doctorsOnly) {
        sql += ' AND is_doctor = 1';
    }
    sql += ' ORDER BY order_index ASC, name ASC';
    const { rows } = await query(sql);
    return rows;
}

export async function listCalendarForDay(staffId: number, dayOfWeek: number, time?: string) {
    const params: unknown[] = [staffId, dayOfWeek];
    let sql = 'SELECT * FROM staff_calendar WHERE staff_id = $1 AND day_of_week = $2';
    if (time) {
        sql += ' AND start_time <= $3 AND end_time > $4';
        params.push(time, time);
    }
    const { rows } = await query(sql, params);
    return rows;
}

export async function hasBlockedAt(staffId: number, dateTime: string) {
    const { rows } = await query(
        `SELECT id FROM staff_blocked_times
         WHERE staff_id = $1 AND start_datetime <= $2 AND end_datetime > $2`,
        [staffId, dateTime]
    );
    return Boolean(rows[0]);
}

export async function hasBookingAt(staffId: number, date: string, time: string) {
    const { rows } = await query(
        `SELECT id FROM bookings
         WHERE staff_id = $1 AND booking_date = $2 AND booking_time = $3 AND status != 'cancelled'`,
        [staffId, date, time]
    );
    return Boolean(rows[0]);
}

export async function listDistinctCalendarDays(staffId: number) {
    const { rows } = await query(
        'SELECT DISTINCT day_of_week FROM staff_calendar WHERE staff_id = $1',
        [staffId]
    );
    return rows;
}

export async function listBlockedInRange(
    staffId: number,
    startDateTime: string,
    endDateTime: string
) {
    const { rows } = await query(
        `SELECT id FROM staff_blocked_times
         WHERE staff_id = $1 AND start_datetime <= $2 AND end_datetime >= $3`,
        [staffId, startDateTime, endDateTime]
    );
    return rows;
}

export async function listCalendarByDay(staffId: number, dayOfWeek: number) {
    const { rows } = await query(
        'SELECT * FROM staff_calendar WHERE staff_id = $1 AND day_of_week = $2 ORDER BY start_time',
        [staffId, dayOfWeek]
    );
    return rows;
}

export async function listBlockedForDate(staffId: number, dateStart: string, dateEnd: string) {
    const { rows } = await query(
        `SELECT * FROM staff_blocked_times
         WHERE staff_id = $1 AND start_datetime <= $2 AND end_datetime >= $3`,
        [staffId, dateEnd, dateStart]
    );
    return rows;
}

export async function listBookingsForDate(staffId: number, date: string) {
    const { rows } = await query(
        `SELECT booking_time, duration_minutes FROM bookings
         WHERE staff_id = $1 AND booking_date = $2 AND status != 'cancelled'`,
        [staffId, date]
    );
    return rows;
}

export async function listWeeklySchedule(staffId: number) {
    const { rows } = await query(
        'SELECT * FROM staff_calendar WHERE staff_id = $1 ORDER BY day_of_week, start_time',
        [staffId]
    );
    return rows;
}

export async function listBlockedTimes(staffId: number) {
    const { rows } = await query(
        'SELECT * FROM staff_blocked_times WHERE staff_id = $1 ORDER BY start_datetime',
        [staffId]
    );
    return rows;
}

export async function listBlockedTimesInCalendarRange(
    staffId: number,
    startDate: string,
    endDate: string
) {
    const { rows } = await query(
        `SELECT * FROM staff_blocked_times
         WHERE staff_id = $1
         AND (
             (start_datetime >= $2 AND start_datetime <= $3) OR
             (end_datetime >= $2 AND end_datetime <= $3) OR
             (start_datetime <= $2 AND end_datetime >= $3)
         )
         ORDER BY start_datetime`,
        [staffId, startDate, endDate]
    );
    return rows;
}

export async function insertBlockedTime(input: {
    staffId: number;
    startDatetime: string;
    endDatetime: string;
    reason: string | null;
}) {
    const { rows } = await query(
        `INSERT INTO staff_blocked_times (staff_id, start_datetime, end_datetime, reason)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [input.staffId, input.startDatetime, input.endDatetime, input.reason]
    );
    return rows[0] ?? null;
}

export async function findBlockedTimeById(staffId: number, blockedTimeId: number) {
    const { rows } = await query(
        'SELECT * FROM staff_blocked_times WHERE id = $1 AND staff_id = $2',
        [blockedTimeId, staffId]
    );
    return rows[0] ?? null;
}

export async function deleteBlockedTime(blockedTimeId: number) {
    await query('DELETE FROM staff_blocked_times WHERE id = $1', [blockedTimeId]);
}

export async function updateStaffConsultationStatus(staffId: number, status: string) {
    await query(
        'UPDATE staff SET consultation_status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [status, staffId]
    );
}

export async function updateStaffConsultationDuration(staffId: number, duration: number) {
    await query(
        'UPDATE staff SET consultation_duration_minutes = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [duration, staffId]
    );
}

export async function clearStaffCalendar(staffId: number) {
    await query('DELETE FROM staff_calendar WHERE staff_id = $1', [staffId]);
}

export async function insertStaffCalendarSlot(input: {
    staffId: number;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    isRecurring: number;
}) {
    await query(
        `INSERT INTO staff_calendar (staff_id, day_of_week, start_time, end_time, is_recurring)
         VALUES ($1, $2, $3, $4, $5)`,
        [input.staffId, input.dayOfWeek, input.startTime, input.endTime, input.isRecurring]
    );
}
