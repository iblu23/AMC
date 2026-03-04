import { query } from '@/db/drizzle';

export type LocalSeoEntityType = 'procedure' | 'staff' | 'news' | 'patient_content';

interface TargetLocationSeed {
    name: string;
    slug: string;
    country: string;
    countryCode: 'PL' | 'DE';
    region: string;
    isPrimary: boolean;
    orderIndex: number;
}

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

const TARGET_LOCATION_SEEDS: TargetLocationSeed[] = [
    {
        name: 'Warszawa',
        slug: 'warszawa',
        country: 'Poland',
        countryCode: 'PL',
        region: 'Mazowieckie',
        isPrimary: true,
        orderIndex: 1,
    },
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
];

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
    const values: unknown[] = [];
    const placeholders = TARGET_LOCATION_SEEDS.map((seed, index) => {
        const base = index * 7;
        values.push(
            seed.name,
            seed.slug,
            'city',
            seed.country,
            seed.countryCode,
            seed.region,
            seed.isPrimary ? 1 : 0
        );
        return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, 1, ${seed.orderIndex})`;
    }).join(',\n');

    await query(
        `INSERT INTO locations (
            name,
            slug,
            type,
            country,
            country_code,
            region,
            is_primary,
            is_active,
            order_index
        ) VALUES ${placeholders}
        ON CONFLICT (slug) DO UPDATE
        SET
            name = EXCLUDED.name,
            type = EXCLUDED.type,
            country = EXCLUDED.country,
            country_code = EXCLUDED.country_code,
            region = EXCLUDED.region,
            is_active = 1,
            is_primary = GREATEST(locations.is_primary, EXCLUDED.is_primary),
            updated_at = NOW()`,
        values
    );

    const { rows } = await query<LocationRow>(
        `SELECT id, name, slug, country
         FROM locations
         WHERE slug = ANY($1)
           AND is_active = 1
         ORDER BY order_index ASC, name ASC`,
        [TARGET_LOCATION_SEEDS.map((seed) => seed.slug)]
    );

    return rows;
}

async function fetchProcedureCandidates(): Promise<GatedCandidateRow[]> {
    const { rows } = await query<GatedCandidateRow>(
        `SELECT id, name AS title, slug, seo_title, seo_description
         FROM procedures
         WHERE is_active = 1`
    );

    return rows;
}

async function fetchStaffCandidates(): Promise<GatedCandidateRow[]> {
    const { rows } = await query<GatedCandidateRow>(
        `SELECT id, name AS title, slug, seo_title, seo_description
         FROM staff
         WHERE is_active = 1`
    );

    return rows;
}

async function fetchNewsCandidates(): Promise<GatedCandidateRow[]> {
    const { rows } = await query<GatedCandidateRow>(
        `SELECT
            id,
            title,
            slug,
            NULLIF(TRIM(COALESCE(seo_metadata->>'seoTitle', '')), '') AS seo_title,
            NULLIF(TRIM(COALESCE(seo_metadata->>'metaDescription', '')), '') AS seo_description
         FROM news
         WHERE is_published = 1`
    );

    return rows;
}

async function fetchPatientFaqCandidates(): Promise<GatedCandidateRow[]> {
    const { rows } = await query<GatedCandidateRow>(
        `SELECT
            id,
            title,
            slug,
            NULLIF(TRIM(COALESCE(seo_metadata->>'seoTitle', '')), '') AS seo_title,
            NULLIF(TRIM(COALESCE(seo_metadata->>'metaDescription', '')), '') AS seo_description
         FROM patient_content
         WHERE is_published = 1
           AND content_type = 'faq'`
    );

    return rows;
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

    const values: unknown[] = [];
    const placeholders = rows
        .map((row, index) => {
            const base = index * 9;
            values.push(
                row.entityType,
                row.entityId,
                row.locationId,
                row.titleVariant,
                row.descriptionVariant,
                row.contentVariant,
                'approved',
                row.canonicalUrl,
                0
            );

            return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9})`;
        })
        .join(',\n');

    const result = await query(
        `INSERT INTO content_locations (
            entity_type,
            entity_id,
            location_id,
            title_variant,
            description_variant,
            content_variant,
            ai_content_status,
            canonical_url,
            is_canonical
        )
        VALUES ${placeholders}
        ON CONFLICT (entity_type, entity_id, location_id) DO NOTHING`,
        values
    );

    return result.rowCount ?? 0;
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

export async function generateAllLocalSeoPages(): Promise<GenerateAllLocalSeoPagesReport> {
    const locations = await ensureTargetLocations();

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
        procedure: await insertContentLocationRows(rowsByType.procedure),
        staff: await insertContentLocationRows(rowsByType.staff),
        news: await insertContentLocationRows(rowsByType.news),
        patient_content: await insertContentLocationRows(rowsByType.patient_content),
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
