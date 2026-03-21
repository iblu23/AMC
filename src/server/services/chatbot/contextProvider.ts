/**
 * Chatbot service – clinic context provider.
 *
 * Builds dynamic context sections from the database based on the
 * user's message intent (keyword matching). This allows the LLM to
 * ground its response in real clinic data.
 */

import { db } from '@/db/drizzle';
import { procedures, services, siteSettings, staff } from '@/db/schema';
import { asc, eq, inArray, sql } from 'drizzle-orm';

/* ------------------------------------------------------------------ */
/*  Intent keywords (multi-language: PL / EN / DE)                    */
/* ------------------------------------------------------------------ */

const TEAM_KEYWORDS = [
    'lekarz',
    'doktor',
    'zespół',
    'specjalista', // PL
    'doctor',
    'team',
    'specialist',
    'physician',
    'surgeon', // EN
    'arzt',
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

function matchesAny(message: string, keywords: readonly string[]): boolean {
    const lower = message.toLowerCase();
    return keywords.some((kw) => lower.includes(kw));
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
    return (
        'TEAM:\n' +
        rows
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
/*  Public API                                                        */
/* ------------------------------------------------------------------ */

/**
 * Build a context string from live database data based on detected
 * intent keywords in the user's message.
 *
 * The context is appended to the system prompt so the LLM can ground
 * its response with real clinic data. Queries that don't match any
 * intent still receive basic clinic info for general questions.
 */
export async function getClinicContext(message: string): Promise<string> {
    const sections: string[] = [];

    /* Run matching queries in parallel for lower latency */
    const fetchers: Array<Promise<string | null>> = [];

    if (matchesAny(message, TEAM_KEYWORDS)) {
        fetchers.push(fetchTeamContext());
    }

    if (matchesAny(message, PROCEDURE_KEYWORDS)) {
        fetchers.push(fetchProcedureContext());
    }

    if (matchesAny(message, SERVICE_KEYWORDS)) {
        fetchers.push(fetchServiceContext());
    }

    /* Always include clinic info when the user asks about bookings, hours,
       contact, or when no specific intent was detected (general questions). */
    const needsClinicInfo =
        matchesAny(message, BOOKING_KEYWORDS) ||
        matchesAny(message, HOURS_KEYWORDS) ||
        matchesAny(message, CONTACT_KEYWORDS) ||
        fetchers.length === 0;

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
