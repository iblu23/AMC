import { db } from '@/db/drizzle';
import {
    contentLocations,
    doctorProcedureLandingPages,
    locations,
    news,
    patientContent,
    procedures,
    staff,
    staffLocations,
    staffProcedures,
} from '@/db/schema';
import { log } from '@/lib/logger';
import { and, asc, desc, eq, inArray, isNotNull, ne, sql } from 'drizzle-orm';

export type LocalSeoEntityType = 'procedure' | 'staff' | 'news' | 'patient_content';

interface LocationRow {
    id: number;
    name: string;
    slug: string;
    country: string;
}

interface GatedCandidateRow {
    id: number;
    title: string;
    slug: string | null;
    seo_title: string | null;
    seo_description: string | null;
}

interface PreparedCandidate {
    id: number;
    title: string;
    slug: string;
    seoTitle: string;
    seoDescription: string;
}

interface CandidateSummary {
    approvedCount: number;
    eligibleCount: number;
    skippedCount: number;
    skipReasons: Array<{
        id: number;
        title: string;
        missingFields: string[];
    }>;
}

interface PreparedGenerationData {
    eligible: PreparedCandidate[];
    summary: CandidateSummary;
}

interface ContentLocationInsertRow {
    entityType: LocalSeoEntityType;
    entityId: number;
    locationId: number;
    titleVariant: string;
    descriptionVariant: string;
    contentVariant: string;
    canonicalUrl: string;
}

type DbErrorLike = {
    code?: string;
    message?: string;
};

function isSchemaCompatibilityError(input: unknown): input is DbErrorLike {
    if (!input || typeof input !== 'object') {
        return false;
    }

    const dbError = input as DbErrorLike;
    if (dbError.code === '42P01' || dbError.code === '42703' || dbError.code === '22P02') {
        return true;
    }

    if (typeof dbError.message === 'string') {
        return (
            dbError.message.includes('does not exist') ||
            dbError.message.includes('undefined column') ||
            dbError.message.includes('invalid input value for enum')
        );
    }

    return false;
}

function emptyByEntityTypeReport() {
    return {
        procedure: {
            approvedCount: 0,
            eligibleCount: 0,
            skippedCount: 0,
            combinationsPlanned: 0,
            created: 0,
            existing: 0,
            skippedExamples: [] as Array<{ id: number; title: string; missingFields: string[] }>,
        },
        staff: {
            approvedCount: 0,
            eligibleCount: 0,
            skippedCount: 0,
            combinationsPlanned: 0,
            created: 0,
            existing: 0,
            skippedExamples: [] as Array<{ id: number; title: string; missingFields: string[] }>,
        },
        news: {
            approvedCount: 0,
            eligibleCount: 0,
            skippedCount: 0,
            combinationsPlanned: 0,
            created: 0,
            existing: 0,
            skippedExamples: [] as Array<{ id: number; title: string; missingFields: string[] }>,
        },
        patient_content: {
            approvedCount: 0,
            eligibleCount: 0,
            skippedCount: 0,
            combinationsPlanned: 0,
            created: 0,
            existing: 0,
            skippedExamples: [] as Array<{ id: number; title: string; missingFields: string[] }>,
        },
    };
}

function buildEmptyGenerationReport(): GenerateAllLocalSeoPagesReport {
    return {
        generatedAt: new Date().toISOString(),
        targetCities: {
            total: 0,
            countries: {},
        },
        byEntityType: emptyByEntityTypeReport(),
        totals: {
            approved: 0,
            eligible: 0,
            skipped: 0,
            plannedCombinations: 0,
            created: 0,
            existing: 0,
        },
    };
}

// Geographic targeting is managed exclusively via the admin Local SEO page
// (locations table). Add or edit target cities there — not in code.
const _NOOP = true; void _NOOP;

const _SEED_DATA_REMOVED = [
    {
        name: 'Kraków',
        slug: 'krakow',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Małopolskie',
        isPrimary: true,
        orderIndex: 2,
    },
    {
        name: 'Wrocław',
        slug: 'wroclaw',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Dolnośląskie',
        isPrimary: true,
        orderIndex: 3,
    },
    {
        name: 'Poznań',
        slug: 'poznan',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Wielkopolskie',
        isPrimary: false,
        orderIndex: 4,
    },
    {
        name: 'Gdańsk',
        slug: 'gdansk',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Pomorskie',
        isPrimary: false,
        orderIndex: 5,
    },
    {
        name: 'Łódź',
        slug: 'lodz',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Łódzkie',
        isPrimary: false,
        orderIndex: 6,
    },
    {
        name: 'Szczecin',
        slug: 'szczecin',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Zachodniopomorskie',
        isPrimary: false,
        orderIndex: 7,
    },
    {
        name: 'Lublin',
        slug: 'lublin',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Lubelskie',
        isPrimary: false,
        orderIndex: 8,
    },
    {
        name: 'Katowice',
        slug: 'katowice',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Śląskie',
        isPrimary: false,
        orderIndex: 9,
    },
    {
        name: 'Bydgoszcz',
        slug: 'bydgoszcz',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Kujawsko-Pomorskie',
        isPrimary: false,
        orderIndex: 10,
    },
    {
        name: 'Białystok',
        slug: 'bialystok',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Podlaskie',
        isPrimary: false,
        orderIndex: 11,
    },
    {
        name: 'Rzeszów',
        slug: 'rzeszow',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Podkarpackie',
        isPrimary: false,
        orderIndex: 12,
    },
    {
        name: 'Berlin',
        slug: 'berlin',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Berlin',
        isPrimary: true,
        orderIndex: 13,
    },
    {
        name: 'Hamburg',
        slug: 'hamburg',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Hamburg',
        isPrimary: true,
        orderIndex: 14,
    },
    {
        name: 'Munich',
        slug: 'munich',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Bavaria',
        isPrimary: true,
        orderIndex: 15,
    },
    {
        name: 'Cologne',
        slug: 'cologne',
        country: 'Germany',
        countryCode: 'DE',
        region: 'North Rhine-Westphalia',
        isPrimary: false,
        orderIndex: 16,
    },
    {
        name: 'Frankfurt am Main',
        slug: 'frankfurt-am-main',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Hesse',
        isPrimary: false,
        orderIndex: 17,
    },
    {
        name: 'Stuttgart',
        slug: 'stuttgart',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Baden-Württemberg',
        isPrimary: false,
        orderIndex: 18,
    },
    {
        name: 'Düsseldorf',
        slug: 'dusseldorf',
        country: 'Germany',
        countryCode: 'DE',
        region: 'North Rhine-Westphalia',
        isPrimary: false,
        orderIndex: 19,
    },
    {
        name: 'Dortmund',
        slug: 'dortmund',
        country: 'Germany',
        countryCode: 'DE',
        region: 'North Rhine-Westphalia',
        isPrimary: false,
        orderIndex: 20,
    },
    {
        name: 'Essen',
        slug: 'essen',
        country: 'Germany',
        countryCode: 'DE',
        region: 'North Rhine-Westphalia',
        isPrimary: false,
        orderIndex: 21,
    },
    {
        name: 'Leipzig',
        slug: 'leipzig',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Saxony',
        isPrimary: false,
        orderIndex: 22,
    },
    {
        name: 'Bremen',
        slug: 'bremen',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Bremen',
        isPrimary: false,
        orderIndex: 23,
    },
    {
        name: 'Hannover',
        slug: 'hannover',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Lower Saxony',
        isPrimary: false,
        orderIndex: 24,
    },
    // Polish additions
    {
        name: 'Olsztyn',
        slug: 'olsztyn',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Warmian-Masurian',
        isPrimary: false,
        orderIndex: 25,
    },
    {
        name: 'Opole',
        slug: 'opole',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Opole',
        isPrimary: false,
        orderIndex: 26,
    },
    {
        name: 'Zielona Góra',
        slug: 'zielona-gora',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Lubusz',
        isPrimary: false,
        orderIndex: 27,
    },
    {
        name: 'Elbląg',
        slug: 'elblag',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Warmian-Masurian',
        isPrimary: false,
        orderIndex: 28,
    },
    {
        name: 'Płock',
        slug: 'plock',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Masovian',
        isPrimary: false,
        orderIndex: 29,
    },
    {
        name: 'Gorzów Wielkopolski',
        slug: 'gorzow-wielkopolski',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Lubusz',
        isPrimary: false,
        orderIndex: 30,
    },
    {
        name: 'Włocławek',
        slug: 'wloclawek',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Kuyavian-Pomeranian',
        isPrimary: false,
        orderIndex: 31,
    },
    {
        name: 'Toruń',
        slug: 'torun',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Kuyavian-Pomeranian',
        isPrimary: false,
        orderIndex: 32,
    },
    {
        name: 'Grudziądz',
        slug: 'grudziadz',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Kuyavian-Pomeranian',
        isPrimary: false,
        orderIndex: 33,
    },
    {
        name: 'Chełm',
        slug: 'chelm',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Lublin',
        isPrimary: false,
        orderIndex: 34,
    },
    {
        name: 'Legnica',
        slug: 'legnica',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Lower Silesian',
        isPrimary: false,
        orderIndex: 35,
    },
    {
        name: 'Kalisz',
        slug: 'kalisz',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Greater Poland',
        isPrimary: false,
        orderIndex: 36,
    },
    {
        name: 'Koszalin',
        slug: 'koszalin',
        country: 'Poland',
        countryCode: 'PL',
        region: 'West Pomeranian',
        isPrimary: false,
        orderIndex: 37,
    },
    // German additions
    {
        name: 'Dresden',
        slug: 'dresden',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Saxony',
        isPrimary: false,
        orderIndex: 38,
    },
    {
        name: 'Nuremberg',
        slug: 'nuremberg',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Bavaria',
        isPrimary: false,
        orderIndex: 39,
    },
    {
        name: 'Bonn',
        slug: 'bonn',
        country: 'Germany',
        countryCode: 'DE',
        region: 'North Rhine-Westphalia',
        isPrimary: false,
        orderIndex: 40,
    },
    {
        name: 'Mannheim',
        slug: 'mannheim',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Baden-Württemberg',
        isPrimary: false,
        orderIndex: 41,
    },
    {
        name: 'Karlsruhe',
        slug: 'karlsruhe',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Baden-Württemberg',
        isPrimary: false,
        orderIndex: 42,
    },
    {
        name: 'Augsburg',
        slug: 'augsburg',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Bavaria',
        isPrimary: false,
        orderIndex: 43,
    },
    {
        name: 'Wiesbaden',
        slug: 'wiesbaden',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Hesse',
        isPrimary: false,
        orderIndex: 44,
    },
    {
        name: 'Mönchengladbach',
        slug: 'monchengladbach',
        country: 'Germany',
        countryCode: 'DE',
        region: 'North Rhine-Westphalia',
        isPrimary: false,
        orderIndex: 45,
    },
    {
        name: 'Braunschweig',
        slug: 'braunschweig',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Lower Saxony',
        isPrimary: false,
        orderIndex: 46,
    },
    {
        name: 'Chemnitz',
        slug: 'chemnitz',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Saxony',
        isPrimary: false,
        orderIndex: 47,
    },
    {
        name: 'Kiel',
        slug: 'kiel',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Schleswig-Holstein',
        isPrimary: false,
        orderIndex: 48,
    },
    {
        name: 'Aachen',
        slug: 'aachen',
        country: 'Germany',
        countryCode: 'DE',
        region: 'North Rhine-Westphalia',
        isPrimary: false,
        orderIndex: 49,
    },
    {
        name: 'Halle',
        slug: 'halle',
        country: 'Germany',
        countryCode: 'DE',
        region: 'Saxony-Anhalt',
        isPrimary: false,
        orderIndex: 50,
    },
] as const;
void _SEED_DATA_REMOVED;

const URL_PREFIX_BY_ENTITY: Record<LocalSeoEntityType, string> = {
    procedure: '/zabiegi',
    staff: '/staff',
    news: '/blog',
    patient_content: '/dla-pacjentow',
};

function hasNonEmptyText(value: string | null | undefined): value is string {
    return typeof value === 'string' && value.trim().length > 0;
}

function buildCanonicalUrl(
    entityType: LocalSeoEntityType,
    slug: string,
    locationSlug: string
): string {
    return `${URL_PREFIX_BY_ENTITY[entityType]}/${slug}/${locationSlug}`;
}

function buildDescriptionVariant(
    baseDescription: string,
    locationName: string,
    country: string
): string {
    return `${baseDescription.trim()} Dostępność konsultacji i opieki okołozabiegowej dla pacjentów z ${locationName}, ${country}.`;
}

function buildContentVariant(
    entityType: LocalSeoEntityType,
    title: string,
    locationName: string
): string {
    switch (entityType) {
        case 'procedure':
            return `Wariant lokalny dla zabiegu „${title}” przygotowany dla pacjentów z ${locationName}.`;
        case 'staff':
            return `Profil specjalisty „${title}” z kontekstem podróży i konsultacji dla pacjentów z ${locationName}.`;
        case 'news':
            return `Artykuł „${title}” rozbudowany o kontekst lokalny dla odbiorców z ${locationName}.`;
        case 'patient_content':
            return `FAQ „${title}” dopasowane do potrzeb pacjentów z ${locationName}.`;
        default:
            return `${title} — ${locationName}`;
    }
}

async function ensureTargetLocations(): Promise<LocationRow[]> {
    try {
        const rows = await db
            .select({
                id: locations.id,
                name: locations.name,
                slug: locations.slug,
                country: locations.country,
            })
            .from(locations)
            .where(
                and(eq(locations.isActive, 1), isNotNull(locations.slug), ne(locations.slug, ''))
            )
            .orderBy(
                desc(locations.isPrimary),
                asc(locations.distanceFromClinicKm),
                asc(locations.orderIndex),
                asc(locations.name)
            );

        if (rows.length > 0) {
            return rows;
        }

        return [];
    } catch (selectError) {
        if (!isSchemaCompatibilityError(selectError)) {
            throw selectError;
        }

        log.warn('Target location select fallback activated', {
            route: 'localSeoGenerationService.ensureTargetLocations',
            error: selectError,
            code: (selectError as DbErrorLike).code ?? 'unknown',
        });

        const rows = await db
            .select({
                id: locations.id,
                name: locations.name,
                slug: locations.slug,
                country: locations.country,
            })
            .from(locations)
            .where(
                and(eq(locations.isActive, 1), isNotNull(locations.slug), ne(locations.slug, ''))
            )
            .orderBy(asc(locations.name));

        return rows;
    }
}

async function fetchProcedureCandidates(): Promise<GatedCandidateRow[]> {
    try {
        const rows = await db
            .select({
                id: procedures.id,
                title: procedures.name,
                slug: procedures.slug,
                seo_title: procedures.seoTitle,
                seo_description: procedures.seoDescription,
            })
            .from(procedures)
            .where(eq(procedures.isActive, 1));

        return rows;
    } catch (queryError) {
        if (!isSchemaCompatibilityError(queryError)) {
            throw queryError;
        }

        log.warn('Procedure candidates query skipped due schema compatibility issue', {
            route: 'localSeoGenerationService.fetchProcedureCandidates',
            error: queryError,
            code: (queryError as DbErrorLike).code ?? 'unknown',
        });

        return [];
    }
}

async function fetchStaffCandidates(): Promise<GatedCandidateRow[]> {
    try {
        const rows = await db
            .select({
                id: staff.id,
                title: staff.name,
                slug: staff.slug,
                seo_title: staff.seoTitle,
                seo_description: staff.seoDescription,
            })
            .from(staff)
            .where(eq(staff.isActive, 1));

        return rows;
    } catch (queryError) {
        if (!isSchemaCompatibilityError(queryError)) {
            throw queryError;
        }

        log.warn('Staff candidates query skipped due schema compatibility issue', {
            route: 'localSeoGenerationService.fetchStaffCandidates',
            error: queryError,
            code: (queryError as DbErrorLike).code ?? 'unknown',
        });

        return [];
    }
}

async function fetchNewsCandidates(): Promise<GatedCandidateRow[]> {
    try {
        const rows = await db
            .select({
                id: news.id,
                title: news.title,
                slug: news.slug,
                seo_title: sql<
                    string | null
                >`NULLIF(TRIM(COALESCE(${news.seoMetadata}->>'seoTitle', '')), '')`.as('seo_title'),
                seo_description: sql<
                    string | null
                >`NULLIF(TRIM(COALESCE(${news.seoMetadata}->>'metaDescription', '')), '')`.as(
                    'seo_description'
                ),
            })
            .from(news)
            .where(eq(news.isPublished, 1));

        return rows;
    } catch (queryError) {
        if (!isSchemaCompatibilityError(queryError)) {
            throw queryError;
        }

        log.warn('News candidates query skipped due schema compatibility issue', {
            route: 'localSeoGenerationService.fetchNewsCandidates',
            error: queryError,
            code: (queryError as DbErrorLike).code ?? 'unknown',
        });

        return [];
    }
}

async function fetchPatientFaqCandidates(): Promise<GatedCandidateRow[]> {
    try {
        const rows = await db
            .select({
                id: patientContent.id,
                title: patientContent.title,
                slug: patientContent.slug,
                seo_title: sql<
                    string | null
                >`NULLIF(TRIM(COALESCE(${patientContent.seoMetadata}->>'seoTitle', '')), '')`.as(
                    'seo_title'
                ),
                seo_description: sql<
                    string | null
                >`NULLIF(TRIM(COALESCE(${patientContent.seoMetadata}->>'metaDescription', '')), '')`.as(
                    'seo_description'
                ),
            })
            .from(patientContent)
            .where(and(eq(patientContent.isPublished, 1), eq(patientContent.contentType, 'faq')));

        return rows;
    } catch (queryError) {
        if (!isSchemaCompatibilityError(queryError)) {
            throw queryError;
        }

        log.warn('Patient FAQ candidates query skipped due schema compatibility issue', {
            route: 'localSeoGenerationService.fetchPatientFaqCandidates',
            error: queryError,
            code: (queryError as DbErrorLike).code ?? 'unknown',
        });

        return [];
    }
}

function prepareEligibleCandidates(candidates: GatedCandidateRow[]): PreparedGenerationData {
    const eligible: PreparedCandidate[] = [];
    const skipReasons: CandidateSummary['skipReasons'] = [];

    for (const candidate of candidates) {
        const missingFields: string[] = [];

        if (!hasNonEmptyText(candidate.slug)) {
            missingFields.push('slug');
        }

        if (!hasNonEmptyText(candidate.seo_title)) {
            missingFields.push('seo_title');
        }

        if (!hasNonEmptyText(candidate.seo_description)) {
            missingFields.push('seo_description');
        }

        if (missingFields.length > 0) {
            skipReasons.push({
                id: candidate.id,
                title: candidate.title,
                missingFields,
            });
            continue;
        }

        const slug = candidate.slug!.trim();
        const seoTitle = candidate.seo_title!.trim();
        const seoDescription = candidate.seo_description!.trim();

        eligible.push({
            id: candidate.id,
            title: candidate.title,
            slug,
            seoTitle,
            seoDescription,
        });
    }

    return {
        eligible,
        summary: {
            approvedCount: candidates.length,
            eligibleCount: eligible.length,
            skippedCount: skipReasons.length,
            skipReasons,
        },
    };
}

function buildRowsForEntityType(
    entityType: LocalSeoEntityType,
    candidates: PreparedCandidate[],
    locations: LocationRow[]
): ContentLocationInsertRow[] {
    const rows: ContentLocationInsertRow[] = [];

    for (const candidate of candidates) {
        for (const location of locations) {
            rows.push({
                entityType,
                entityId: candidate.id,
                locationId: location.id,
                titleVariant: `${candidate.seoTitle} — ${location.name}`,
                descriptionVariant: buildDescriptionVariant(
                    candidate.seoDescription,
                    location.name,
                    location.country
                ),
                contentVariant: buildContentVariant(entityType, candidate.title, location.name),
                canonicalUrl: buildCanonicalUrl(entityType, candidate.slug, location.slug),
            });
        }
    }

    return rows;
}

async function insertContentLocationRows(rows: ContentLocationInsertRow[]): Promise<number> {
    if (rows.length === 0) {
        return 0;
    }

    const affected = await db
        .insert(contentLocations)
        .values(
            rows.map((row) => ({
                entityType: row.entityType,
                entityId: row.entityId,
                locationId: row.locationId,
                titleVariant: row.titleVariant,
                descriptionVariant: row.descriptionVariant,
                contentVariant: row.contentVariant,
                aiContentStatus: 'approved' as const,
                canonicalUrl: row.canonicalUrl,
                isCanonical: 0,
            }))
        )
        .onConflictDoUpdate({
            target: [
                contentLocations.entityType,
                contentLocations.entityId,
                contentLocations.locationId,
            ],
            set: {
                titleVariant: sql`excluded.title_variant`,
                descriptionVariant: sql`excluded.description_variant`,
                contentVariant: sql`excluded.content_variant`,
                aiContentStatus: sql`excluded.ai_content_status`,
                canonicalUrl: sql`excluded.canonical_url`,
                isCanonical: sql`excluded.is_canonical`,
                isDeleted: 0,
                deletedAt: null,
                deletedBy: null,
                updatedAt: sql`NOW()`,
            },
            setWhere: eq(contentLocations.isDeleted, 1),
        })
        .returning({ id: contentLocations.id });

    return affected.length;
}

async function insertRowsByEntityType(
    entityType: LocalSeoEntityType,
    rows: ContentLocationInsertRow[]
): Promise<number> {
    try {
        return await insertContentLocationRows(rows);
    } catch (insertError) {
        if (!isSchemaCompatibilityError(insertError)) {
            throw insertError;
        }

        log.warn('Content location insert skipped for entity type due schema compatibility issue', {
            route: 'localSeoGenerationService.insertRowsByEntityType',
            entityType,
            attemptedRows: rows.length,
            error: insertError,
            code: (insertError as DbErrorLike).code ?? 'unknown',
        });

        return 0;
    }
}

export interface GenerateAllLocalSeoPagesReport {
    generatedAt: string;
    targetCities: {
        total: number;
        countries: Record<string, number>;
    };
    byEntityType: Record<
        LocalSeoEntityType,
        {
            approvedCount: number;
            eligibleCount: number;
            skippedCount: number;
            combinationsPlanned: number;
            created: number;
            existing: number;
            skippedExamples: Array<{
                id: number;
                title: string;
                missingFields: string[];
            }>;
        }
    >;
    totals: {
        approved: number;
        eligible: number;
        skipped: number;
        plannedCombinations: number;
        created: number;
        existing: number;
    };
}

export interface DeleteAllLocalSeoPagesReport {
    deleted: number;
    mode: 'soft' | 'permanent';
}

export async function generateAllLocalSeoPages(): Promise<GenerateAllLocalSeoPagesReport> {
    let locations: LocationRow[];

    try {
        locations = await ensureTargetLocations();
    } catch (locationError) {
        if (!isSchemaCompatibilityError(locationError)) {
            throw locationError;
        }

        log.warn('Local SEO generation returned empty report due schema compatibility issue', {
            route: 'localSeoGenerationService.generateAllLocalSeoPages',
            error: locationError,
            code: (locationError as DbErrorLike).code ?? 'unknown',
        });

        return buildEmptyGenerationReport();
    }

    const [procedureRows, staffRows, newsRows, patientFaqRows] = await Promise.all([
        fetchProcedureCandidates(),
        fetchStaffCandidates(),
        fetchNewsCandidates(),
        fetchPatientFaqCandidates(),
    ]);

    const procedure = prepareEligibleCandidates(procedureRows);
    const staff = prepareEligibleCandidates(staffRows);
    const news = prepareEligibleCandidates(newsRows);
    const patientContent = prepareEligibleCandidates(patientFaqRows);

    const rowsByType: Record<LocalSeoEntityType, ContentLocationInsertRow[]> = {
        procedure: buildRowsForEntityType('procedure', procedure.eligible, locations),
        staff: buildRowsForEntityType('staff', staff.eligible, locations),
        news: buildRowsForEntityType('news', news.eligible, locations),
        patient_content: buildRowsForEntityType(
            'patient_content',
            patientContent.eligible,
            locations
        ),
    };

    const createdByType: Record<LocalSeoEntityType, number> = {
        procedure: await insertRowsByEntityType('procedure', rowsByType.procedure),
        staff: await insertRowsByEntityType('staff', rowsByType.staff),
        news: await insertRowsByEntityType('news', rowsByType.news),
        patient_content: await insertRowsByEntityType(
            'patient_content',
            rowsByType.patient_content
        ),
    };

    const plannedByType: Record<LocalSeoEntityType, number> = {
        procedure: rowsByType.procedure.length,
        staff: rowsByType.staff.length,
        news: rowsByType.news.length,
        patient_content: rowsByType.patient_content.length,
    };

    const countries = locations.reduce<Record<string, number>>((acc, location) => {
        acc[location.country] = (acc[location.country] ?? 0) + 1;
        return acc;
    }, {});

    const byEntityType = {
        procedure: {
            approvedCount: procedure.summary.approvedCount,
            eligibleCount: procedure.summary.eligibleCount,
            skippedCount: procedure.summary.skippedCount,
            combinationsPlanned: plannedByType.procedure,
            created: createdByType.procedure,
            existing: plannedByType.procedure - createdByType.procedure,
            skippedExamples: procedure.summary.skipReasons.slice(0, 10),
        },
        staff: {
            approvedCount: staff.summary.approvedCount,
            eligibleCount: staff.summary.eligibleCount,
            skippedCount: staff.summary.skippedCount,
            combinationsPlanned: plannedByType.staff,
            created: createdByType.staff,
            existing: plannedByType.staff - createdByType.staff,
            skippedExamples: staff.summary.skipReasons.slice(0, 10),
        },
        news: {
            approvedCount: news.summary.approvedCount,
            eligibleCount: news.summary.eligibleCount,
            skippedCount: news.summary.skippedCount,
            combinationsPlanned: plannedByType.news,
            created: createdByType.news,
            existing: plannedByType.news - createdByType.news,
            skippedExamples: news.summary.skipReasons.slice(0, 10),
        },
        patient_content: {
            approvedCount: patientContent.summary.approvedCount,
            eligibleCount: patientContent.summary.eligibleCount,
            skippedCount: patientContent.summary.skippedCount,
            combinationsPlanned: plannedByType.patient_content,
            created: createdByType.patient_content,
            existing: plannedByType.patient_content - createdByType.patient_content,
            skippedExamples: patientContent.summary.skipReasons.slice(0, 10),
        },
    };

    const totals = {
        approved:
            byEntityType.procedure.approvedCount +
            byEntityType.staff.approvedCount +
            byEntityType.news.approvedCount +
            byEntityType.patient_content.approvedCount,
        eligible:
            byEntityType.procedure.eligibleCount +
            byEntityType.staff.eligibleCount +
            byEntityType.news.eligibleCount +
            byEntityType.patient_content.eligibleCount,
        skipped:
            byEntityType.procedure.skippedCount +
            byEntityType.staff.skippedCount +
            byEntityType.news.skippedCount +
            byEntityType.patient_content.skippedCount,
        plannedCombinations:
            byEntityType.procedure.combinationsPlanned +
            byEntityType.staff.combinationsPlanned +
            byEntityType.news.combinationsPlanned +
            byEntityType.patient_content.combinationsPlanned,
        created:
            byEntityType.procedure.created +
            byEntityType.staff.created +
            byEntityType.news.created +
            byEntityType.patient_content.created,
        existing:
            byEntityType.procedure.existing +
            byEntityType.staff.existing +
            byEntityType.news.existing +
            byEntityType.patient_content.existing,
    };

    return {
        generatedAt: new Date().toISOString(),
        targetCities: {
            total: locations.length,
            countries,
        },
        byEntityType,
        totals,
    };
}

export async function deleteAllGeneratedLocalSeoPages(options: {
    adminId: number;
    permanent?: boolean;
}): Promise<DeleteAllLocalSeoPagesReport> {
    if (options.permanent) {
        const result = await db.delete(contentLocations).returning({ id: contentLocations.id });
        return {
            deleted: result.length,
            mode: 'permanent',
        };
    }

    const result = await db
        .update(contentLocations)
        .set({
            isDeleted: 1,
            deletedAt: sql`NOW()`,
            deletedBy: options.adminId,
            updatedAt: sql`NOW()`,
        })
        .where(eq(contentLocations.isDeleted, 0))
        .returning({ id: contentLocations.id });

    return {
        deleted: result.length,
        mode: 'soft',
    };
}

export interface GenerateDoctorProcedureLandingPagesReport {
    generatedAt: string;
    locationsProcessed: number;
    tripletsPlanned: number;
    created: number;
    existing: number;
    skipped: number;
    skipReasons: Array<{ staffId: number; procedureId: number; locationId: number; reason: string }>;
}

export async function generateDoctorProcedureLandingPages(): Promise<GenerateDoctorProcedureLandingPagesReport> {
    const skipReasons: GenerateDoctorProcedureLandingPagesReport['skipReasons'] = [];

    const activeLocations = await db
        .select({ id: locations.id, name: locations.name, slug: locations.slug })
        .from(locations)
        .where(eq(locations.isActive, 1))
        .orderBy(asc(locations.name));

    if (activeLocations.length === 0) {
        return {
            generatedAt: new Date().toISOString(),
            locationsProcessed: 0,
            tripletsPlanned: 0,
            created: 0,
            existing: 0,
            skipped: 0,
            skipReasons: [],
        };
    }

    const locationIds = activeLocations.map((l) => l.id);

    const [staffLocationRows, spRows, activeStaff, activeProcedures] = await Promise.all([
        db
            .select({ staffId: staffLocations.staffId, locationId: staffLocations.locationId })
            .from(staffLocations)
            .where(and(eq(staffLocations.isActive, 1), inArray(staffLocations.locationId, locationIds))),
        db
            .select({ staffId: staffProcedures.staffId, procedureId: staffProcedures.procedureId })
            .from(staffProcedures),
        db
            .select({ id: staff.id, slug: staff.slug, name: staff.name })
            .from(staff)
            .where(and(eq(staff.isActive, 1), isNotNull(staff.slug))),
        db
            .select({ id: procedures.id, slug: procedures.slug, name: procedures.name })
            .from(procedures)
            .where(and(eq(procedures.isActive, 1), isNotNull(procedures.slug))),
    ]);

    const staffByLocation = new Map<number, Set<number>>();
    for (const row of staffLocationRows) {
        if (!staffByLocation.has(row.locationId)) staffByLocation.set(row.locationId, new Set());
        staffByLocation.get(row.locationId)!.add(row.staffId);
    }

    const proceduresByStaff = new Map<number, Set<number>>();
    for (const row of spRows) {
        if (!proceduresByStaff.has(row.staffId)) proceduresByStaff.set(row.staffId, new Set());
        proceduresByStaff.get(row.staffId)!.add(row.procedureId);
    }

    const staffMap = new Map(activeStaff.map((s) => [s.id, s]));
    const procedureMap = new Map(activeProcedures.map((p) => [p.id, p]));

    const existing = await db
        .select({
            staffId: doctorProcedureLandingPages.staffId,
            procedureId: doctorProcedureLandingPages.procedureId,
            locationId: doctorProcedureLandingPages.locationId,
        })
        .from(doctorProcedureLandingPages)
        .where(eq(doctorProcedureLandingPages.isDeleted, 0));

    const existingSet = new Set(
        existing.map((r) => `${r.staffId}:${r.procedureId}:${r.locationId}`)
    );

    type InsertRow = typeof doctorProcedureLandingPages.$inferInsert;
    const toInsert: InsertRow[] = [];
    let tripletsPlanned = 0;
    let existingCount = 0;

    for (const location of activeLocations) {
        const locationStaffIds = staffByLocation.get(location.id);
        if (!locationStaffIds || locationStaffIds.size === 0) continue;

        for (const staffId of locationStaffIds) {
            const staffMember = staffMap.get(staffId);
            if (!staffMember?.slug) {
                skipReasons.push({ staffId, procedureId: 0, locationId: location.id, reason: 'staff_no_slug' });
                continue;
            }

            const staffProcedureIds = proceduresByStaff.get(staffId);
            if (!staffProcedureIds || staffProcedureIds.size === 0) continue;

            for (const procedureId of staffProcedureIds) {
                const procedure = procedureMap.get(procedureId);
                if (!procedure?.slug) {
                    skipReasons.push({ staffId, procedureId, locationId: location.id, reason: 'procedure_no_slug' });
                    continue;
                }

                tripletsPlanned++;
                const key = `${staffId}:${procedureId}:${location.id}`;

                if (existingSet.has(key)) {
                    existingCount++;
                    continue;
                }

                const pageSlug = `${staffMember.slug}-${procedure.slug}`;

                toInsert.push({
                    staffId,
                    procedureId,
                    locationId: location.id,
                    pageSlug,
                    isPublished: 1,
                    isDeleted: 0,
                });
            }
        }
    }

    let createdCount = 0;

    if (toInsert.length > 0) {
        const BATCH = 100;
        for (let i = 0; i < toInsert.length; i += BATCH) {
            const batch = toInsert.slice(i, i + BATCH);
            try {
                const result = await db
                    .insert(doctorProcedureLandingPages)
                    .values(batch)
                    .onConflictDoNothing()
                    .returning({ id: doctorProcedureLandingPages.id });
                createdCount += result.length;
            } catch (err) {
                log.error('generateDoctorProcedureLandingPages batch insert error', {
                    batchStart: i,
                    batchSize: batch.length,
                    error: err instanceof Error ? err.message : String(err),
                });
            }
        }
    }

    return {
        generatedAt: new Date().toISOString(),
        locationsProcessed: activeLocations.length,
        tripletsPlanned,
        created: createdCount,
        existing: existingCount,
        skipped: skipReasons.length,
        skipReasons: skipReasons.slice(0, 50),
    };
}
