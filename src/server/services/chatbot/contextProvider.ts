/**
 * Chatbot service – clinic context provider.
 *
 * Builds dynamic context sections from the database based on the
 * user's message intent (keyword matching). This allows the LLM to
 * ground its response in real clinic data.
 */

import { db } from '@/db/drizzle';
import {
    priceCatalogDoctorOverrides,
    priceCatalogEntryStaff,
    priceCatalogEntries,
    procedureTreatments,
    procedures,
    services,
    siteSettings,
    staff,
    staffProcedures,
} from '@/db/schema';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';

/* ------------------------------------------------------------------ */
/*  Intent keywords (multi-language: PL / EN / DE)                    */
/* ------------------------------------------------------------------ */

const TEAM_KEYWORDS = [
    'lekarz',
    'lekarze',
    'chirurg',
    'chirurdzy',
    'doktor',
    'doktorzy',
    'zespół',
    'specjalista', // PL
    'doctor',
    'doctors',
    'team',
    'specialist',
    'specialists',
    'physician',
    'physicians',
    'surgeon', // EN
    'surgeons',
    'arzt',
    'arzte',
    'ärzte',
    'team',
    'spezialist', // DE
] as const;

const PROCEDURE_KEYWORDS = [
    'zabieg',
    'procedur',
    'operacj', // PL
    'treatment',
    'procedure',
    'surgery',
    'operation', // EN
    'behandlung',
    'eingriff',
    'operation', // DE
    'cena',
    'price',
    'preis',
    'koszt',
    'cost',
    'kosten', // price intents
] as const;

const DETAILED_PROCEDURE_KEYWORDS = [
    // Breast procedures
    'biust',
    'breast',
    'brust',
    'piersi',
    'implant',
    'implanty',
    'augmentation',
    'mastopexy',
    'lift',
    'reduction',
    'redukcja',
    // Facial procedures
    'twarz',
    'face',
    'gesicht',
    'rhinoplasty',
    'nose',
    'nos',
    'facelift',
    'liposuction',
    'lipo',
    'lipoaspiracja',
    // Body procedures
    'brzuch',
    'abdomen',
    'tummy',
    'bauch',
    'body',
    'ciało',
    'liposukcja',
    'fettabsaugung',
    // Non-surgical
    'botox',
    'filler',
    'wypełniacz',
    'mezoterapia',
    'mezotherapy',
    'laser',
    'peeling',
    'dermapen',
    // Specific treatment names
    'mammoplasty',
    'mammoplastik',
    'abdominoplasty',
    'blepharoplasty',
    'otoplasty',
    'lipofilling',
    'fat grafting',
    'przeszczep',
] as const;

const DOCTOR_PRICING_KEYWORDS = [
    'ile u',
    'ile kosztuje u',
    'cena u',
    'ceny u',
    'cena u lekarza',
    'cena u doktora',
    'ile kosztuje u lekarza',
    'ile kosztuje u doktora',
    'ile placic',
    'platnosc',
    'doctor price',
    'doctor prices',
    'how much with',
    'price with',
    'cost with',
    'price with doctor',
    'cost with doctor',
    'price with surgeon',
    'cost with surgeon',
    'arzt preis',
    'wie viel bei',
] as const;

const DOCTOR_ASSIGNMENT_KEYWORDS = [
    'which doctor',
    'which doctors',
    'what doctor',
    'what doctors',
    'which surgeon',
    'which surgeons',
    'what surgeon',
    'what surgeons',
    'who performs',
    'who perform',
    'who does',
    'who do',
    'who can perform',
    'who can do',
    'ktory lekarz',
    'ktora lekarka',
    'ktorego lekarza',
    'jaki lekarz',
    'jakiego lekarza',
    'ktory doktor',
    'ktorego doktora',
    'jaki doktor',
    'ktory chirurg',
    'kto wykonuje',
    'kto robi',
    'kto przeprowadza',
    'welcher arzt',
    'welche arzte',
    'wer macht',
    'wer fuhrt durch',
] as const;

const SERVICE_KEYWORDS = [
    'usługa',
    'service',
    'dienstleistung', // service intents
] as const;

const BOOKING_KEYWORDS = [
    'wizyta',
    'rezerwacja',
    'termin',
    'umów', // PL
    'appointment',
    'booking',
    'schedule',
    'book', // EN
    'termin',
    'buchung',
    'vereinbar', // DE
] as const;

const HOURS_KEYWORDS = [
    'godzin',
    'otwart',
    'kiedy', // PL
    'hours',
    'open',
    'when', // EN
    'öffnungszeit',
    'geöffnet',
    'wann', // DE
] as const;

const CONTACT_KEYWORDS = [
    'kontakt',
    'adres',
    'telefon',
    'mail',
    'gdzie', // PL
    'contact',
    'address',
    'phone',
    'email',
    'location',
    'where',
    'directions', // EN
    'kontakt',
    'adresse',
    'telefon',
    'wo',
    'anfahrt', // DE
] as const;

/* ------------------------------------------------------------------ */
/*  Keyword matcher                                                   */
/* ------------------------------------------------------------------ */

function normalizeIntentText(value: string): string {
    return value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function matchesAny(message: string, keywords: readonly string[]): boolean {
    const normalizedMessage = normalizeIntentText(message);
    return keywords.some((keyword) => normalizedMessage.includes(normalizeIntentText(keyword)));
}

function isPriorityDoctor(name: string | null | undefined): boolean {
    if (!name) return false;
    return normalizeIntentText(name).includes('artur sliwinski');
}

function compareDoctorsByPriority(
    left: { name: string | null | undefined },
    right: { name: string | null | undefined }
): number {
    const leftIsPriority = isPriorityDoctor(left.name);
    const rightIsPriority = isPriorityDoctor(right.name);

    if (leftIsPriority !== rightIsPriority) {
        return leftIsPriority ? -1 : 1;
    }

    return (left.name || '').localeCompare(right.name || '', 'pl', { sensitivity: 'base' });
}

export function resolveClinicContextIntent(message: string) {
    const hasTeamIntent = matchesAny(message, TEAM_KEYWORDS);
    const hasProcedureIntent = matchesAny(message, PROCEDURE_KEYWORDS);
    const hasDetailedProcedureIntent = matchesAny(message, DETAILED_PROCEDURE_KEYWORDS);
    const hasDoctorPricingIntent = matchesAny(message, DOCTOR_PRICING_KEYWORDS);
    const hasDoctorAssignmentIntent =
        hasDoctorPricingIntent ||
        hasDetailedProcedureIntent ||
        matchesAny(message, DOCTOR_ASSIGNMENT_KEYWORDS) ||
        ((hasProcedureIntent || hasDetailedProcedureIntent) && hasTeamIntent);
    const hasServiceIntent = matchesAny(message, SERVICE_KEYWORDS);
    const needsClinicInfo =
        matchesAny(message, BOOKING_KEYWORDS) ||
        matchesAny(message, HOURS_KEYWORDS) ||
        matchesAny(message, CONTACT_KEYWORDS);

    return {
        hasTeamIntent,
        hasProcedureIntent,
        hasDetailedProcedureIntent,
        hasDoctorPricingIntent,
        shouldFetchDoctorPricing: hasDoctorPricingIntent || hasDetailedProcedureIntent,
        hasDoctorAssignmentIntent,
        hasServiceIntent,
        shouldFetchPriceCatalog:
            hasProcedureIntent || hasDetailedProcedureIntent || hasDoctorPricingIntent,
        needsClinicInfo,
    };
}

/* ------------------------------------------------------------------ */
/*  Static clinic contact data (authoritative fallback)               */
/* ------------------------------------------------------------------ */

const CLINIC_CONTACT_DATA = `CLINIC CONTACT:
- Name: Art Medical Center (AMC)
- Address: ul. Mariana Langiewicza 28/U1, 70-263 Szczecin, Polska
- Phone: +48 91 820 20 20
- Mobile: +48 797 702 401
- Email: amc@artmedicalcenter.eu
- Country: Poland (Polska)`;

/* ------------------------------------------------------------------ */
/*  Context section builders                                          */
/* ------------------------------------------------------------------ */

async function fetchTeamContext(): Promise<string | null> {
    const rows = await db
        .select({
            name: staff.name,
            title: staff.title,
            specialization: staff.specialization,
        })
        .from(staff)
        .where(eq(staff.isActive, 1))
        .orderBy(asc(staff.orderIndex))
        .limit(10);

    if (rows.length === 0) return null;

    const orderedRows = [...rows].sort(compareDoctorsByPriority);

    return (
        'TEAM:\n' +
        orderedRows
            .map(
                (r) => `- ${r.name}: ${r.title}${r.specialization ? ` (${r.specialization})` : ''}`
            )
            .join('\n')
    );
}

async function fetchProcedureContext(): Promise<string | null> {
    const rows = await db
        .select({
            name: procedures.name,
            category: procedures.category,
            price: procedures.price,
            duration_minutes: procedures.durationMinutes,
        })
        .from(procedures)
        .where(eq(procedures.isActive, 1))
        .orderBy(sql`${procedures.category} NULLS LAST`, asc(procedures.name))
        .limit(20);
    if (rows.length === 0) return null;
    return (
        'PROCEDURES:\n' +
        rows
            .map(
                (r) =>
                    `- ${r.name} (${r.category || 'General'}): ${r.price} PLN, ${r.duration_minutes} min`
            )
            .join('\n')
    );
}

async function fetchServiceContext(): Promise<string | null> {
    const rows = await db
        .select({
            name: services.name,
            category: services.category,
            price: services.price,
            duration_minutes: services.durationMinutes,
        })
        .from(services)
        .where(eq(services.isActive, 1))
        .orderBy(sql`${services.category} NULLS LAST`, asc(services.name))
        .limit(15);
    if (rows.length === 0) return null;
    return (
        'SERVICES:\n' +
        rows
            .map(
                (r) =>
                    `- ${r.name} (${r.category || 'General'}): ${r.price} PLN, ${r.duration_minutes} min`
            )
            .join('\n')
    );
}

async function fetchClinicInfo(): Promise<string | null> {
    const clinicKeys = ['clinic_hours', 'clinic_address', 'clinic_phone', 'clinic_email'];
    const rows = await db
        .select({
            setting_key: siteSettings.key,
            setting_value: siteSettings.value,
        })
        .from(siteSettings)
        .where(inArray(siteSettings.key, clinicKeys));
    if (rows.length === 0) return null;
    return 'CLINIC INFO:\n' + rows.map((r) => `- ${r.setting_key}: ${r.setting_value}`).join('\n');
}

/* ------------------------------------------------------------------ */
/*  Enhanced context fetchers for AMC Concierge                        */
/* ------------------------------------------------------------------ */

async function fetchDetailedProcedureContext(): Promise<string | null> {
    const rows = await db
        .select({
            procedure_id: procedures.id,
            procedure_name: procedures.name,
            procedure_slug: procedures.slug,
            category: procedures.category,
            description: procedures.description,
            detailed_description: procedures.detailedDescription,
            requirements: procedures.requirements,
            preparations: procedures.preparations,
            contraindications: procedures.contraindications,
            adverse_events: procedures.adverseEvents,
            recovery_time: procedures.recoveryTime,
            results: procedures.results,
        })
        .from(procedures)
        .where(eq(procedures.isActive, 1))
        .orderBy(sql`${procedures.category} NULLS LAST`, asc(procedures.name))
        .limit(30);

    if (rows.length === 0) return null;

    return (
        'PROCEDURES DETAILED:\n' +
        rows
            .map((r) => {
                const parts: string[] = [`- ${r.procedure_name} (${r.category || 'General'})`];
                if (r.description)
                    parts.push(
                        `  Description: ${r.description.substring(0, 200)}${r.description.length > 200 ? '...' : ''}`
                    );
                if (r.requirements)
                    parts.push(
                        `  Requirements: ${r.requirements.substring(0, 150)}${r.requirements.length > 150 ? '...' : ''}`
                    );
                if (r.preparations)
                    parts.push(
                        `  Preparations: ${r.preparations.substring(0, 150)}${r.preparations.length > 150 ? '...' : ''}`
                    );
                if (r.recovery_time) parts.push(`  Recovery: ${r.recovery_time}`);
                if (r.results)
                    parts.push(
                        `  Results: ${r.results.substring(0, 150)}${r.results.length > 150 ? '...' : ''}`
                    );
                return parts.join('\n');
            })
            .join('\n\n')
    );
}

async function fetchProcedureTreatmentsContext(): Promise<string | null> {
    const rows = await db
        .select({
            procedure_id: procedureTreatments.procedureId,
            locale: procedureTreatments.locale,
            about_procedure: procedureTreatments.aboutProcedure,
            indications: procedureTreatments.indications,
            effects: procedureTreatments.effects,
            procedure_course: procedureTreatments.procedureCourse,
            consultation_and_qualification: procedureTreatments.consultationAndQualification,
            preparation_for_procedure: procedureTreatments.preparationForProcedure,
            convalescence: procedureTreatments.convalescence,
            contraindications: procedureTreatments.contraindications,
            possible_complications: procedureTreatments.possibleComplications,
            scope: procedureTreatments.scope,
            objective: procedureTreatments.objective,
            duration: procedureTreatments.duration,
        })
        .from(procedureTreatments)
        .where(eq(procedureTreatments.editorialStatus, 'published'))
        .orderBy(desc(procedureTreatments.publishedAt))
        .limit(20);

    if (rows.length === 0) return null;

    return (
        'PROCEDURE TREATMENTS (Published):\n' +
        rows
            .map((r, index) => {
                const parts: string[] = [
                    `[${index + 1}] Procedure ID ${r.procedure_id} (${r.locale || 'pl'})`,
                ];
                if (r.objective)
                    parts.push(
                        `  Objective: ${r.objective.substring(0, 150)}${r.objective.length > 150 ? '...' : ''}`
                    );
                if (r.about_procedure)
                    parts.push(
                        `  About: ${r.about_procedure.substring(0, 200)}${r.about_procedure.length > 200 ? '...' : ''}`
                    );
                if (r.indications)
                    parts.push(
                        `  Indications: ${r.indications.substring(0, 150)}${r.indications.length > 150 ? '...' : ''}`
                    );
                if (r.effects)
                    parts.push(
                        `  Effects: ${r.effects.substring(0, 150)}${r.effects.length > 150 ? '...' : ''}`
                    );
                if (r.convalescence)
                    parts.push(
                        `  Recovery: ${r.convalescence.substring(0, 150)}${r.convalescence.length > 150 ? '...' : ''}`
                    );
                if (r.duration) parts.push(`  Duration: ${r.duration}`);
                return parts.join('\n');
            })
            .join('\n\n')
    );
}

async function fetchDoctorPricingContext(): Promise<string | null> {
    const rows = await db
        .select({
            doctor_name: staff.name,
            doctor_title: staff.title,
            doctor_specialization: staff.specialization,
            procedure_name: sql<string>`COALESCE(${priceCatalogEntries.procedureName}, ${procedures.name}, ${priceCatalogEntries.name})`,
            price: sql<number>`${priceCatalogDoctorOverrides.price}::float8`,
            price_text: priceCatalogDoctorOverrides.priceText,
            price_mode: sql<string>`COALESCE(${priceCatalogDoctorOverrides.priceMode}, 'exact')`,
            price_range_min: sql<
                number | null
            >`${priceCatalogDoctorOverrides.priceRangeMin}::float8`,
            price_range_max: sql<
                number | null
            >`${priceCatalogDoctorOverrides.priceRangeMax}::float8`,
        })
        .from(priceCatalogDoctorOverrides)
        .innerJoin(staff, eq(staff.id, priceCatalogDoctorOverrides.staffId))
        .innerJoin(
            priceCatalogEntries,
            eq(priceCatalogEntries.id, priceCatalogDoctorOverrides.priceCatalogEntryId)
        )
        .leftJoin(procedures, eq(procedures.id, priceCatalogDoctorOverrides.procedureId))
        .where(
            and(eq(staff.isActive, 1), eq(staff.isDoctor, 1), eq(priceCatalogEntries.isArchived, 0))
        )
        .orderBy(
            asc(staff.name),
            asc(sql`COALESCE(${procedures.name}, ${priceCatalogEntries.name})`)
        )
        .limit(50);

    if (rows.length === 0) return null;

    const orderedRows = [...rows].sort((left, right) => {
        const doctorOrder = compareDoctorsByPriority(
            { name: left.doctor_name },
            { name: right.doctor_name }
        );

        if (doctorOrder !== 0) {
            return doctorOrder;
        }

        return left.procedure_name.localeCompare(right.procedure_name, 'pl', {
            sensitivity: 'base',
        });
    });

    return (
        'DOCTOR-SPECIFIC PRICES:\n' +
        orderedRows
            .map((r) => {
                let priceDisplay: string;
                if (
                    r.price_mode === 'range' &&
                    r.price_range_min != null &&
                    r.price_range_max != null
                ) {
                    priceDisplay = `${r.price_range_min}-${r.price_range_max} PLN (range)`;
                } else if (r.price_text) {
                    priceDisplay = `${r.price} PLN (${r.price_text})`;
                } else {
                    priceDisplay = `${r.price} PLN`;
                }
                return `- ${r.procedure_name}: ${priceDisplay} — Dr. ${r.doctor_name}${r.doctor_title ? ` (${r.doctor_title})` : ''}${r.doctor_specialization ? ` [${r.doctor_specialization}]` : ''}`;
            })
            .join('\n')
    );
}

async function fetchDoctorProcedureAssignments(): Promise<string | null> {
    const [staffRows, legacyAssignmentRows, overrideAssignmentRows, entryStaffAssignmentRows] =
        await Promise.all([
            // Get all active doctors
            db
                .select({
                    id: staff.id,
                    name: staff.name,
                    title: staff.title,
                    specialization: staff.specialization,
                    best_procedures: staff.bestProcedures,
                })
                .from(staff)
                .where(and(eq(staff.isActive, 1), eq(staff.isDoctor, 1)))
                .orderBy(asc(staff.orderIndex), asc(staff.name)),
            // Legacy staff → procedure assignments
            db
                .select({
                    staff_id: staffProcedures.staffId,
                    procedure_id: staffProcedures.procedureId,
                    procedure_name: procedures.name,
                })
                .from(staffProcedures)
                .innerJoin(procedures, eq(procedures.id, staffProcedures.procedureId))
                .where(eq(procedures.isActive, 1)),
            // Doctor-specific price overrides tied to visible price catalog entries
            db
                .select({
                    staff_id: priceCatalogDoctorOverrides.staffId,
                    procedure_id: sql<
                        number | null
                    >`COALESCE(${priceCatalogDoctorOverrides.procedureId}, ${priceCatalogEntries.procedureId})`,
                    procedure_name: sql<string>`COALESCE(${priceCatalogEntries.procedureName}, ${procedures.name}, ${priceCatalogEntries.name})`,
                })
                .from(priceCatalogDoctorOverrides)
                .innerJoin(
                    priceCatalogEntries,
                    eq(priceCatalogEntries.id, priceCatalogDoctorOverrides.priceCatalogEntryId)
                )
                .leftJoin(procedures, eq(procedures.id, priceCatalogDoctorOverrides.procedureId))
                .where(
                    and(eq(priceCatalogEntries.isActive, 1), eq(priceCatalogEntries.isArchived, 0))
                ),
            // Price catalog entry ↔ staff assignments for visible procedure-linked entries
            db
                .select({
                    staff_id: priceCatalogEntryStaff.staffId,
                    procedure_id: priceCatalogEntries.procedureId,
                    procedure_name: sql<string>`COALESCE(${priceCatalogEntries.procedureName}, ${procedures.name}, ${priceCatalogEntries.name})`,
                })
                .from(priceCatalogEntryStaff)
                .innerJoin(
                    priceCatalogEntries,
                    eq(priceCatalogEntries.id, priceCatalogEntryStaff.priceCatalogEntryId)
                )
                .leftJoin(procedures, eq(procedures.id, priceCatalogEntries.procedureId))
                .where(
                    and(eq(priceCatalogEntries.isActive, 1), eq(priceCatalogEntries.isArchived, 0))
                ),
        ]);

    if (staffRows.length === 0) return null;

    const orderedStaffRows = [...staffRows].sort(compareDoctorsByPriority);

    const assignmentRows = [
        ...legacyAssignmentRows,
        ...overrideAssignmentRows,
        ...entryStaffAssignmentRows,
    ];

    // Build assignments map
    const assignments = new Map<number, string[]>();
    for (const row of assignmentRows) {
        const existing = assignments.get(row.staff_id) ?? [];
        if (row.procedure_name && !existing.includes(row.procedure_name)) {
            existing.push(row.procedure_name);
        }
        assignments.set(row.staff_id, existing);
    }

    return (
        'DOCTOR PROCEDURE ASSIGNMENTS:\n' +
        orderedStaffRows
            .map((doctor) => {
                const procedures = assignments.get(doctor.id) ?? [];
                const bestProcs = doctor.best_procedures
                    ? doctor.best_procedures
                          .split(',')
                          .map((p) => p.trim())
                          .filter(Boolean)
                    : [];
                const allProcedures = [...new Set([...procedures, ...bestProcs])];

                const parts: string[] = [
                    `- Dr. ${doctor.name}${doctor.title ? ` (${doctor.title})` : ''}${doctor.specialization ? ` — ${doctor.specialization}` : ''}`,
                ];
                if (allProcedures.length > 0) {
                    parts.push(
                        `  Performs: ${allProcedures.slice(0, 8).join(', ')}${allProcedures.length > 8 ? '...' : ''}`
                    );
                }
                return parts.join('\n');
            })
            .join('\n')
    );
}

async function fetchPriceCatalogContext(): Promise<string | null> {
    const rows = await db
        .select({
            name: priceCatalogEntries.name,
            procedure_name: priceCatalogEntries.procedureName,
            category: priceCatalogEntries.category,
            price: sql<number | null>`${priceCatalogEntries.price}::float8`,
            price_text: priceCatalogEntries.priceText,
            exact_price: sql<number | null>`${priceCatalogEntries.exactPrice}::float8`,
            price_range_min: sql<number | null>`${priceCatalogEntries.priceRangeMin}::float8`,
            price_range_max: sql<number | null>`${priceCatalogEntries.priceRangeMax}::float8`,
            duration: priceCatalogEntries.duration,
            short_description: priceCatalogEntries.shortDescription,
        })
        .from(priceCatalogEntries)
        .where(and(eq(priceCatalogEntries.isActive, 1), eq(priceCatalogEntries.isArchived, 0)))
        .orderBy(sql`${priceCatalogEntries.category} NULLS LAST`, asc(priceCatalogEntries.name))
        .limit(40);

    if (rows.length === 0) return null;

    return (
        'PRICE CATALOG:\n' +
        rows
            .map((r) => {
                const displayName = r.procedure_name || r.name;
                let priceDisplay = 'Price on request';
                if (r.exact_price != null) {
                    priceDisplay = `${r.exact_price} PLN`;
                } else if (r.price != null) {
                    priceDisplay = `${r.price} PLN`;
                } else if (r.price_range_min != null && r.price_range_max != null) {
                    priceDisplay = `${r.price_range_min}-${r.price_range_max} PLN`;
                } else if (r.price_text) {
                    priceDisplay = r.price_text;
                }
                const parts: string[] = [
                    `- ${displayName}${r.category ? ` (${r.category})` : ''}: ${priceDisplay}`,
                ];
                if (r.duration) parts.push(`  Duration: ${r.duration}`);
                if (r.short_description)
                    parts.push(
                        `  Info: ${r.short_description.substring(0, 100)}${r.short_description.length > 100 ? '...' : ''}`
                    );
                return parts.join('\n');
            })
            .join('\n')
    );
}

/* ------------------------------------------------------------------ */
/*  Public API                                                        */
/* ------------------------------------------------------------------ */

/**
 * Build a context string from live database data based on detected
 * intent keywords in the user's message.
 *
 * The context is appended to the system prompt so the LLM can ground
 * its response with real clinic data. Queries that don't match any
 * intent still receive basic clinic info for general questions.
 *
 * Enhanced for AMC Concierge: includes detailed procedure descriptions,
 * doctor-specific pricing, and doctor-procedure assignments.
 */
export async function getClinicContext(message: string): Promise<string> {
    const sections: string[] = [];
    const intent = resolveClinicContextIntent(message);

    /* Run matching queries in parallel for lower latency */
    const fetchers: Array<Promise<string | null>> = [];

    if (intent.hasTeamIntent) {
        fetchers.push(fetchTeamContext());
    }

    if (intent.hasProcedureIntent) {
        fetchers.push(fetchProcedureContext());
    }

    // Enhanced context: detailed procedure descriptions when specific procedures mentioned
    if (intent.hasDetailedProcedureIntent) {
        fetchers.push(fetchDetailedProcedureContext());
        fetchers.push(fetchProcedureTreatmentsContext());
    }

    if (intent.shouldFetchPriceCatalog) {
        fetchers.push(fetchPriceCatalogContext());
    }

    if (intent.shouldFetchDoctorPricing) {
        fetchers.push(fetchDoctorPricingContext());
    }

    if (intent.hasDoctorAssignmentIntent) {
        fetchers.push(fetchDoctorProcedureAssignments());
    }

    if (intent.hasServiceIntent) {
        fetchers.push(fetchServiceContext());
    }

    /* Always include clinic info when the user asks about bookings, hours,
       contact, or when no specific intent was detected (general questions). */
    const needsClinicInfo = intent.needsClinicInfo || fetchers.length === 0;

    if (needsClinicInfo) {
        fetchers.push(fetchClinicInfo());
    }

    const results = await Promise.allSettled(fetchers);

    for (const result of results) {
        if (result.status === 'fulfilled' && result.value) {
            sections.push(result.value);
        }
    }

    /* Always append authoritative clinic contact data so the chatbot
       can answer contact/location questions even if site_settings is empty. */
    sections.push(CLINIC_CONTACT_DATA);

    return sections.join('\n\n');
}
