import type { Metadata } from 'next';
import { resolveCountryMarketSlug } from '@/lib/countryMarketSitemap';
import { SEO_CONFIG, getSiteUrlForLocale } from '@/lib/seoConfig';

export type CountrySlug = 'germany' | 'uk' | 'usa' | 'poland';

export interface CountryHubConfig {
    slug: CountrySlug;
    countryName: string;
    languageTag: 'de-DE' | 'en-GB' | 'en-US' | 'pl-PL';
    targetKeywords: string[];
    introduction: string;
    cityMentions: string[];
    cityLinks: Array<{ slug: string; name: string }>;
    procedureLinks: Array<{ slug: ProcedureSlug; name: string }>;
    comparisonLinks: Array<{ slug: ComparisonSlug; name: string }>;
    trustSignals?: string[];
    conversionSteps?: string[];
}

export interface DbLocation {
    id: number;
    name: string;
    slug: string;
    type: string;
    country: string;
    countryCode: string;
    region: string | null;
    distanceFromClinicKm: number | null;
    metaTitle: string | null;
    metaDescription: string | null;
    seoKeywords: string | null;
    parkingInfo: string | null;
    publicTransportInfo: string | null;
    accommodationInfo: string | null;
    nearbyLandmarks: string[] | null;
    isActive: boolean;
    isPrimary: boolean;
    orderIndex: number;
}

export interface CityPageConfig {
    countrySlug: CountrySlug;
    slug: string;
    cityName: string;
    targetKeyword: string;
    travelLogistics: string[];
    airportRoutes: string[];
    costComparison: string[];
    geoTestimonials: string[];
    faq: Array<{ question: string; answer: string }>;
    bookingPathway?: string[];
}

export type ProcedureSlug =
    | 'breast-augmentation'
    | 'tummy-tuck'
    | 'facelift'
    | 'rhinoplasty'
    | 'liposuction';

export interface ProcedureAuthorityConfig {
    slug: ProcedureSlug;
    name: string;
    title: string;
    description: string;
    keywords: string[];
    summary: string;
    linkedHubs: CountrySlug[];
    decisionChecklist?: string[];
    recoveryMilestones?: string[];
    primaryComparisonSlug?: ComparisonSlug;
}

export type ComparisonSlug =
    | 'germany-vs-poland-plastic-surgery-cost'
    | 'uk-vs-poland-breast-augmentation'
    | 'usa-vs-europe-facelift-cost'
    | 'is-plastic-surgery-in-poland-safe';

export interface ComparisonPageConfig {
    slug: ComparisonSlug;
    title: string;
    description: string;
    keywords: string[];
    summary: string;
    linkedHubs: CountrySlug[];
    keyFactors?: string[];
    actionPlan?: string[];
}

const SITE_URL = getSiteUrlForLocale('en');
const DEFAULT_SOCIAL_IMAGE = {
    url: SEO_CONFIG.defaultImage,
    width: 1200,
    height: 630,
    alt: `${SEO_CONFIG.siteName} logo`,
} as const;

// ─── DB Query Helpers ────────────────────────────────────────────────────────────
// Geographic targeting data is managed exclusively via the admin Local SEO page.
// These helpers query the `locations` table — the single source of truth.

interface LocationDbRow {
    id: number;
    name: string;
    slug: string;
    type: string;
    country: string;
    country_code: string;
    region: string | null;
    distance_from_clinic_km: number | null;
    meta_title: string | null;
    meta_description: string | null;
    seo_keywords: string | null;
    parking_info: string | null;
    public_transport_info: string | null;
    accommodation_info: string | null;
    nearby_landmarks: unknown;
    is_active: number;
    is_primary: number;
    order_index: number;
}

function rowToDbLocation(row: LocationDbRow): DbLocation {
    return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        type: row.type,
        country: row.country,
        countryCode: row.country_code,
        region: row.region,
        distanceFromClinicKm: row.distance_from_clinic_km,
        metaTitle: row.meta_title,
        metaDescription: row.meta_description,
        seoKeywords: row.seo_keywords,
        parkingInfo: row.parking_info,
        publicTransportInfo: row.public_transport_info,
        accommodationInfo: row.accommodation_info,
        nearbyLandmarks: Array.isArray(row.nearby_landmarks)
            ? (row.nearby_landmarks as string[])
            : null,
        isActive: Boolean(row.is_active),
        isPrimary: Boolean(row.is_primary),
        orderIndex: row.order_index,
    };
}

export async function getLocationBySlugFromDb(slug: string): Promise<DbLocation | null> {
    const { query } = await import('@/db/drizzle');
    const { rows } = await query<LocationDbRow>(
        'SELECT * FROM locations WHERE slug = $1 AND is_active = 1',
        [slug]
    );
    return rows[0] ? rowToDbLocation(rows[0]) : null;
}

export async function getLocationsByCountryFromDb(countryCode: string): Promise<DbLocation[]> {
    const { query } = await import('@/db/drizzle');
    const { rows } = await query<LocationDbRow>(
        'SELECT * FROM locations WHERE country_code = $1 AND is_active = 1 ORDER BY is_primary DESC, order_index ASC, name ASC',
        [countryCode]
    );
    return rows.map(rowToDbLocation);
}

export async function getAllActiveLocationsFromDb(): Promise<DbLocation[]> {
    const { query } = await import('@/db/drizzle');
    const { rows } = await query<LocationDbRow>(
        'SELECT * FROM locations WHERE is_active = 1 ORDER BY is_primary DESC, order_index ASC, name ASC',
        []
    );
    return rows.map(rowToDbLocation);
}

// ─── LEGACY COMPAT (kept for gradual migration) ──────────────────────────────────
// The static COUNTRY_HUBS constant below is intentionally removed.
// All country/city/procedure authority page data is now managed via admin Local SEO.
// The (country-markets) pages fetch their data from getLocationBySlugFromDb() above.

/** @deprecated Use getLocationBySlugFromDb() — data is now DB-managed via Local SEO admin */
export const COUNTRY_HUBS: Record<CountrySlug, CountryHubConfig> = {
    germany: {
        slug: 'germany',
        countryName: 'Germany',
        languageTag: 'de-DE',
        targetKeywords: [
            'plastic surgery in poland for germans',
            'german patients plastic surgery abroad',
            'cost of plastic surgery germany vs poland',
        ],
        introduction:
            'Plastic surgery in Poland for Germans: this Germany hub helps German patients compare cost, safety, and treatment pathways when choosing surgery abroad.',
        cityMentions: ['Berlin', 'Hamburg', 'Munich'],
        cityLinks: [
            { slug: 'berlin', name: 'Berlin' },
            { slug: 'hamburg', name: 'Hamburg' },
            { slug: 'munich', name: 'Munich' },
        ],
        procedureLinks: [
            { slug: 'breast-augmentation', name: 'Breast Augmentation' },
            { slug: 'facelift', name: 'Facelift' },
        ],
        comparisonLinks: [
            {
                slug: 'germany-vs-poland-plastic-surgery-cost',
                name: 'Germany vs Poland Plastic Surgery Cost',
            },
            {
                slug: 'is-plastic-surgery-in-poland-safe',
                name: 'Is Plastic Surgery in Poland Safe?',
            },
        ],
        trustSignals: [
            'No fake local branch addresses outside Szczecin; treatment location remains transparent.',
            'Structured informed-consent flow with pre-travel qualification and post-op checkpoints.',
            'Cross-border planning support focused on realistic downtime and return travel readiness.',
        ],
        conversionSteps: [
            'Submit consultation request with target procedure and timeframe.',
            'Complete remote medical qualification and receive travel-safe planning window.',
            'Confirm in-clinic assessment, procedure date, and staged follow-up timeline.',
        ],
    },
    uk: {
        slug: 'uk',
        countryName: 'United Kingdom',
        languageTag: 'en-GB',
        targetKeywords: [
            'plastic surgery abroad from uk',
            'cheap cosmetic surgery europe',
            'uk vs poland plastic surgery cost',
        ],
        introduction:
            'Plastic surgery abroad from UK: this hub compares private UK pricing versus Poland pathways, including logistics, downtime planning, and safety checkpoints.',
        cityMentions: ['London', 'Manchester'],
        cityLinks: [
            { slug: 'london', name: 'London' },
            { slug: 'manchester', name: 'Manchester' },
        ],
        procedureLinks: [
            { slug: 'tummy-tuck', name: 'Tummy Tuck' },
            { slug: 'breast-augmentation', name: 'Breast Augmentation' },
        ],
        comparisonLinks: [
            { slug: 'uk-vs-poland-breast-augmentation', name: 'UK vs Poland Breast Augmentation' },
            {
                slug: 'is-plastic-surgery-in-poland-safe',
                name: 'Is Plastic Surgery in Poland Safe?',
            },
        ],
        trustSignals: [
            'No UK satellite clinic claims; procedures are performed at the real Szczecin location.',
            'Clear private-care risk disclosure and informed-consent pathway for UK patients.',
            'Structured pre-travel and post-op checkpoints designed for cross-border continuity.',
        ],
        conversionSteps: [
            'Book virtual consultation and submit medical history for initial qualification.',
            'Review provisional treatment pathway, cost scope, and expected downtime window.',
            'Confirm travel dates, in-clinic assessment, and staged follow-up plan.',
        ],
    },
    usa: {
        slug: 'usa',
        countryName: 'United States',
        languageTag: 'en-US',
        targetKeywords: [
            'medical tourism europe',
            'us plastic surgery cost vs europe',
            'affordable surgery abroad usa',
        ],
        introduction:
            'Medical tourism Europe hub for US patients comparing plastic surgery cost versus Europe, with long-haul recovery and continuity-of-care planning.',
        cityMentions: ['New York City', 'Los Angeles'],
        cityLinks: [
            { slug: 'new-york', name: 'New York City' },
            { slug: 'los-angeles', name: 'Los Angeles' },
        ],
        procedureLinks: [
            { slug: 'facelift', name: 'Facelift' },
            { slug: 'rhinoplasty', name: 'Rhinoplasty' },
        ],
        comparisonLinks: [
            { slug: 'usa-vs-europe-facelift-cost', name: 'USA vs Europe Facelift Cost' },
            {
                slug: 'is-plastic-surgery-in-poland-safe',
                name: 'Is Plastic Surgery in Poland Safe?',
            },
        ],
        trustSignals: [
            'No US local office claims; surgical care is provided at the verified Szczecin clinic address.',
            'Long-haul patient planning includes explicit consent, recovery, and return-flight risk framing.',
            'Cross-border continuity guidance is documented for post-op coordination after returning to the US.',
        ],
        conversionSteps: [
            'Start with virtual consultation and medical eligibility screening.',
            'Receive procedure pathway with travel-safe recovery timeline and cost scope.',
            'Confirm treatment dates, in-clinic assessment, and staged follow-up checkpoints.',
        ],
    },
    poland: {
        slug: 'poland',
        countryName: 'Poland',
        languageTag: 'pl-PL',
        targetKeywords: ['plastic surgery szczecin', 'luxury plastic surgery poland'],
        introduction:
            'Luxury plastic surgery Poland hub centered on Szczecin, with domestic travel pathways from Warsaw and Poznań for procedure planning and follow-up.',
        cityMentions: ['Warsaw', 'Poznań'],
        cityLinks: [
            { slug: 'warsaw', name: 'Warsaw' },
            { slug: 'poznan', name: 'Poznań' },
        ],
        procedureLinks: [
            { slug: 'rhinoplasty', name: 'Rhinoplasty' },
            { slug: 'liposuction', name: 'Liposuction' },
        ],
        comparisonLinks: [
            {
                slug: 'is-plastic-surgery-in-poland-safe',
                name: 'Is Plastic Surgery in Poland Safe?',
            },
            {
                slug: 'germany-vs-poland-plastic-surgery-cost',
                name: 'Germany vs Poland Plastic Surgery Cost',
            },
        ],
        trustSignals: [
            'Only real clinic location details are published for Szczecin; no virtual city branches.',
            'Domestic patient pathways prioritize transparent candidacy and informed-consent standards.',
            'Follow-up planning is structured around clear post-op checkpoints and recovery milestones.',
        ],
        conversionSteps: [
            'Book consultation and submit key medical background details.',
            'Review procedure options, qualification criteria, and expected recovery timeline.',
            'Confirm surgery date in Szczecin and planned post-op follow-up schedule.',
        ],
    },
};

export const CITY_PAGES: Record<string, CityPageConfig> = {
    'germany/berlin': {
        countrySlug: 'germany',
        slug: 'berlin',
        cityName: 'Berlin',
        targetKeyword: 'plastic surgery in poland for germans berlin',
        travelLogistics: [
            'Fast rail and road access from Berlin to Szczecin supports short pre-op trips.',
            'Most Berlin patients complete virtual consultation first, then travel for in-person qualification.',
            'Recovery planning usually combines clinic observation with hotel-based follow-up in Szczecin.',
        ],
        airportRoutes: [
            'Berlin Brandenburg (BER) to Szczecin via rail/transfer corridor.',
            'BER to Goleniów (SZZ) with onward private transfer when flight schedules align.',
        ],
        costComparison: [
            'Berlin private clinic pricing is typically higher than equivalent pathways in Poland.',
            'Poland packages often include clearer post-op support windows and accommodation guidance.',
        ],
        geoTestimonials: [
            'Patients from Berlin value German-speaking care coordination and predictable travel windows.',
            'Common feedback highlights comfort from structured follow-up checkpoints after return home.',
        ],
        faq: [
            {
                question: 'How long should Berlin patients stay in Szczecin after surgery?',
                answer: 'Most itineraries reserve 5-10 days depending on procedure type and follow-up milestones.',
            },
            {
                question: 'Can pre-op documents be reviewed in German before travel?',
                answer: 'Yes. Remote pre-screening and consent preparation are handled before arrival whenever possible.',
            },
        ],
        bookingPathway: [
            'Remote consultation and candidacy review (Berlin-based patient profile).',
            'Travel window planning from BER with pre-op and post-op buffer days.',
            'Surgery, monitored recovery, and structured return readiness assessment.',
        ],
    },
    'germany/hamburg': {
        countrySlug: 'germany',
        slug: 'hamburg',
        cityName: 'Hamburg',
        targetKeyword: 'hamburg plastic surgery abroad poland',
        travelLogistics: [
            'Hamburg patients usually combine train and transfer planning for predictable arrival times.',
            'Digital pre-assessment reduces on-site decision stress and shortens pre-op timeline.',
            'Discharge travel timing is coordinated around swelling, mobility, and surgeon clearance.',
        ],
        airportRoutes: [
            'Hamburg Airport (HAM) to Berlin (BER) or direct rail corridors onward to Szczecin.',
            'HAM to Goleniów (SZZ) via connecting flights when seasonal routes are available.',
        ],
        costComparison: [
            'Hamburg cosmetic surgery pricing often carries higher facility overhead than Polish centers.',
            'Cross-border planning can improve budget control while preserving surgeon-led standards.',
        ],
        geoTestimonials: [
            'Patients from Hamburg report value in transparent all-in planning over fragmented local pricing.',
            'Frequent praise focuses on clear recovery instructions before return travel.',
        ],
        faq: [
            {
                question: 'Is overnight monitoring available before returning to Hamburg?',
                answer: 'Yes, post-op monitoring windows are aligned to the procedure risk profile and travel plan.',
            },
            {
                question: 'Do Hamburg patients need a companion for return travel?',
                answer: 'For moderate and major procedures, a companion is commonly recommended for comfort and safety.',
            },
        ],
    },
    'germany/munich': {
        countrySlug: 'germany',
        slug: 'munich',
        cityName: 'Munich',
        targetKeyword: 'munich patients surgery in poland',
        travelLogistics: [
            'Munich patients generally plan longer stays due to distance and flight logistics.',
            'Remote consultation stages are used to minimize unnecessary travel before surgery.',
            'Post-op checks are structured to fit return schedules to southern Germany.',
        ],
        airportRoutes: [
            'Munich Airport (MUC) to Berlin (BER) plus rail or private transfer to Szczecin.',
            'MUC to Goleniów (SZZ) via connecting routes depending on season and availability.',
        ],
        costComparison: [
            'Munich private cosmetic surgery costs are commonly higher versus equivalent Polish treatment plans.',
            'Travel-inclusive pathways often remain cost-competitive for elective procedures.',
        ],
        geoTestimonials: [
            'Patients from Munich cite strong pre-op communication as a key decision factor.',
            'Structured post-op travel readiness checks are often noted as confidence-building.',
        ],
        faq: [
            {
                question: 'Can Munich patients combine multiple procedures in one trip?',
                answer: 'Combination planning depends on safety criteria, examination findings, and recovery requirements.',
            },
            {
                question: 'Are virtual follow-ups available after returning to Munich?',
                answer: 'Yes, remote follow-up checkpoints are commonly used alongside local continuity guidance.',
            },
        ],
    },
    'uk/london': {
        countrySlug: 'uk',
        slug: 'london',
        cityName: 'London',
        targetKeyword: 'plastic surgery abroad from london',
        travelLogistics: [
            'London patients often use staged planning: virtual consult, travel booking, in-clinic qualification.',
            'Recovery windows are scheduled to avoid immediate long transfers after surgery.',
            'Aftercare plans include documented guidance for GP or private clinician continuity if needed.',
        ],
        airportRoutes: [
            'London Heathrow (LHR) or Gatwick (LGW) to Berlin (BER) with transfer to Szczecin.',
            'LHR/LGW to Szczecin Goleniów (SZZ) via connecting routes.',
        ],
        costComparison: [
            'London private cosmetic surgery fees are often significantly above cross-border options.',
            'Poland pathways can improve value while preserving consultant-led surgical standards.',
        ],
        geoTestimonials: [
            'London patients frequently appreciate clear expectations on downtime and travel safety.',
            'Reported positives include transparent package scope versus fragmented UK private pricing.',
        ],
        faq: [
            {
                question: 'How many days should London patients reserve before flying home?',
                answer: 'Typical plans reserve 6-12 days depending on procedure complexity and recovery progress.',
            },
            {
                question: 'Is post-op documentation suitable for UK continuity care?',
                answer: 'Yes, discharge and follow-up summaries are prepared to support continuity discussions at home.',
            },
        ],
        bookingPathway: [
            'Virtual eligibility call and procedure-priority planning for London-based timelines.',
            'Flight and stay scheduling aligned with pre-op assessment and immediate recovery period.',
            'Surgery in Szczecin with monitored recovery and return-to-UK readiness review.',
        ],
    },
    'uk/manchester': {
        countrySlug: 'uk',
        slug: 'manchester',
        cityName: 'Manchester',
        targetKeyword: 'manchester cosmetic surgery abroad poland',
        travelLogistics: [
            'Manchester patients typically plan direct rail-air combinations to reduce travel-day stress.',
            'Pre-op labs and imaging are coordinated in advance when clinically appropriate.',
            'Return timing is linked to mobility, swelling, and surgeon-led recovery checkpoints.',
        ],
        airportRoutes: [
            'Manchester Airport (MAN) to Berlin (BER) with onward transfer to Szczecin.',
            'MAN to Goleniów (SZZ) via connecting routes when available.',
        ],
        costComparison: [
            'Manchester private market pricing can exceed Polish treatment pathways for comparable procedures.',
            'Travel-inclusive plans are often still competitive for self-funded elective surgery.',
        ],
        geoTestimonials: [
            'Patients from Manchester value itinerary clarity and realistic recovery planning.',
            'Feedback often mentions confidence from structured communication before and after surgery.',
        ],
        faq: [
            {
                question: 'Can Manchester patients book remote pre-op consultations?',
                answer: 'Yes, remote consultation is typically the first step before committing to travel.',
            },
            {
                question: 'Do you support staged follow-up after return to Manchester?',
                answer: 'Yes, staged virtual follow-up can be aligned with your home recovery timeline.',
            },
        ],
    },
    'usa/new-york': {
        countrySlug: 'usa',
        slug: 'new-york',
        cityName: 'New York City',
        targetKeyword: 'affordable surgery abroad from new york',
        travelLogistics: [
            'New York City patients usually plan a longer recovery stay due to transatlantic travel.',
            'Pre-travel screening and medical history review are completed before flight booking.',
            'Post-op clearance is aligned with long-haul mobility and safety guidance.',
        ],
        airportRoutes: [
            'JFK or Newark (EWR) to Berlin (BER), then transfer corridor to Szczecin.',
            'JFK/EWR to Goleniów (SZZ) via major European hubs depending on seasonal schedules.',
        ],
        costComparison: [
            'NYC private surgery pricing is frequently much higher than equivalent European pathways.',
            'Even after travel and accommodation, many procedures remain cost-advantaged in Poland.',
        ],
        geoTestimonials: [
            'NYC patients highlight value in transparent cost planning before committing to travel.',
            'Long-haul patients report reassurance from clearly structured post-op milestones.',
        ],
        faq: [
            {
                question: 'How long should NYC patients stay in Europe after surgery?',
                answer: 'For major procedures, 10-14 days is common to support safe recovery before long-haul return.',
            },
            {
                question: 'Is a companion recommended for return flights to New York?',
                answer: 'For many procedures, yes. Companion travel support improves comfort and logistics safety.',
            },
        ],
        bookingPathway: [
            'Remote consultation and candidacy review with long-haul travel constraints in mind.',
            'Transatlantic itinerary planning with protected recovery window before return.',
            'In-clinic treatment and staged follow-up milestones before US return travel.',
        ],
    },
    'usa/los-angeles': {
        countrySlug: 'usa',
        slug: 'los-angeles',
        cityName: 'Los Angeles',
        targetKeyword: 'los angeles surgery abroad europe',
        travelLogistics: [
            'Los Angeles patients usually plan multi-week travel due to distance and time-zone shifts.',
            'Virtual planning phases reduce uncertainty before international travel commitments.',
            'Return-to-flight timing follows clinical review and long-haul risk management guidance.',
        ],
        airportRoutes: [
            'LAX to Berlin (BER) with onward transfer to Szczecin.',
            'LAX to Goleniów (SZZ) via major EU connecting hubs when routes are available.',
        ],
        costComparison: [
            'LA cosmetic surgery costs can substantially exceed European alternatives for selected procedures.',
            'Integrated surgery-plus-travel planning can preserve value while maintaining safety protocols.',
        ],
        geoTestimonials: [
            'Patients from Los Angeles often cite transparent planning as the main reason to travel abroad.',
            'Travel-distance patients value clear timelines for checkups and return readiness.',
        ],
        faq: [
            {
                question: 'Can LA patients complete most assessments before departure?',
                answer: 'Yes, most planning steps are completed remotely, with final in-person qualification on arrival.',
            },
            {
                question: 'What is the biggest planning factor for LA medical travel?',
                answer: 'Recovery-safe flight timing is the key factor, especially for major body or facial surgery.',
            },
        ],
        bookingPathway: [
            'Virtual pre-assessment and procedure pathway fit for long-distance travel.',
            'Travel and accommodation scheduling around surgeon-advised recovery requirements.',
            'Treatment in Szczecin followed by readiness-to-fly review for transatlantic return.',
        ],
    },
    'poland/warsaw': {
        countrySlug: 'poland',
        slug: 'warsaw',
        cityName: 'Warsaw',
        targetKeyword: 'plastic surgery szczecin from warsaw',
        travelLogistics: [
            'Warsaw patients often use rail or short domestic flights for qualification and surgery visits.',
            'Treatment pathways are coordinated from Warsaw consultations to Szczecin procedure dates.',
            'Domestic recovery logistics simplify follow-up and continuity planning.',
        ],
        airportRoutes: [
            'Warsaw Chopin (WAW) to Szczecin Goleniów (SZZ) via domestic connections.',
            'Direct rail corridor from Warsaw to Szczecin for planned treatment visits.',
        ],
        costComparison: [
            'Warsaw private pricing can be higher than regional treatment pathways in Szczecin.',
            'Patients often choose Szczecin for surgeon access and transparent cost structuring.',
        ],
        geoTestimonials: [
            'Warsaw patients report high trust in clearly communicated qualification criteria.',
            'Domestic travelers value straightforward scheduling and post-op review access.',
        ],
        faq: [
            {
                question: 'Is surgery performed in Warsaw?',
                answer: 'No. Procedures are performed at the real clinic location in Szczecin with planned travel support.',
            },
            {
                question: 'Can Warsaw patients return home quickly after surgery?',
                answer: 'Return timing depends on procedure type and surgeon-approved recovery milestones.',
            },
        ],
        bookingPathway: [
            'Consultation and candidacy confirmation for Warsaw-to-Szczecin care pathway.',
            'Domestic travel timing aligned with pre-op preparation and early recovery needs.',
            'Procedure in Szczecin with planned check-ins before safe return to Warsaw.',
        ],
    },
    'poland/poznan': {
        countrySlug: 'poland',
        slug: 'poznan',
        cityName: 'Poznań',
        targetKeyword: 'luxury plastic surgery poland poznan szczecin',
        travelLogistics: [
            'Poznań patients benefit from short domestic travel windows to Szczecin.',
            'Consultation and surgery planning are coordinated to reduce unnecessary repeat trips.',
            'Follow-up scheduling is designed for efficient domestic travel continuity.',
        ],
        airportRoutes: [
            'Poznań–Ławica (POZ) to Szczecin Goleniów (SZZ) via domestic/connecting routes.',
            'Rail and road connections between Poznań and Szczecin for planned visits.',
        ],
        costComparison: [
            'Poznań private cosmetic surgery pricing can vary significantly by provider and scope.',
            'Szczecin pathways emphasize package transparency and documented post-op milestones.',
        ],
        geoTestimonials: [
            'Patients from Poznań highlight convenience and clear pre-op preparation guidance.',
            'Common feedback emphasizes confidence from structured aftercare communication.',
        ],
        faq: [
            {
                question: 'Do Poznań patients need overnight stays in Szczecin?',
                answer: 'For many procedures, yes. Overnight observation may be recommended by the surgeon.',
            },
            {
                question: 'Where is the physical clinic address located?',
                answer: `The physical clinic address is in ${SEO_CONFIG.clinic.address.addressLocality}, ${SEO_CONFIG.clinic.address.streetAddress}.`,
            },
        ],
        bookingPathway: [
            'Initial consultation and treatment candidacy planning for Poznań patients.',
            'Travel plan synchronized with surgery date and post-op observation period.',
            'Szczecin-based procedure and follow-up schedule before return to Poznań.',
        ],
    },
};

export const PROCEDURE_AUTHORITY_PAGES: Record<ProcedureSlug, ProcedureAuthorityConfig> = {
    'breast-augmentation': {
        slug: 'breast-augmentation',
        name: 'Breast Augmentation',
        title: 'Breast Augmentation in Poland: Surgeon-Led Planning & Recovery',
        description:
            'Comprehensive breast augmentation authority page for patients comparing quality, recovery, and travel planning for surgery in Poland.',
        keywords: [
            'breast augmentation poland',
            'breast implants europe',
            'plastic surgery poland',
        ],
        summary:
            'This page targets high-intent breast augmentation queries with safety-first planning, expected recovery timelines, and cross-border patient guidance.',
        linkedHubs: ['germany', 'uk'],
        decisionChecklist: [
            'Implant profile and sizing strategy based on anatomy, skin quality, and goal alignment.',
            'Scar placement options and expected visibility trade-offs over time.',
            'Full pathway budgeting including surgery, recovery stay, and follow-up planning.',
        ],
        recoveryMilestones: [
            'Early recovery and mobility phase in the first post-op days.',
            'Progressive activity return with surgeon-guided checks.',
            'Longer-term shape stabilization and scar maturation period.',
        ],
        primaryComparisonSlug: 'germany-vs-poland-plastic-surgery-cost',
    },
    'tummy-tuck': {
        slug: 'tummy-tuck',
        name: 'Tummy Tuck',
        title: 'Tummy Tuck in Europe: Poland Recovery Pathway & Cost Clarity',
        description:
            'Authority page for abdominoplasty (tummy tuck) with planning details for international and domestic patients traveling to Poland.',
        keywords: ['tummy tuck poland', 'abdominoplasty europe', 'cosmetic surgery abroad'],
        summary:
            'This page explains candidacy, recovery stages, and how to compare tummy tuck pathways between Poland and higher-cost markets.',
        linkedHubs: ['uk', 'poland'],
        decisionChecklist: [
            'Assess skin excess, muscle separation, and realistic contour goals for candidacy fit.',
            'Compare expected scar placement, compression protocol, and support requirements.',
            'Model total pathway cost including surgery, accommodation, and follow-up checkpoints.',
        ],
        recoveryMilestones: [
            'Early mobility and swelling control phase with close monitoring.',
            'Progressive activity return based on surgeon-led healing checkpoints.',
            'Longer-term contour stabilization and scar maturation follow-up.',
        ],
        primaryComparisonSlug: 'uk-vs-poland-breast-augmentation',
    },
    facelift: {
        slug: 'facelift',
        name: 'Facelift',
        title: 'Facelift Surgery in Poland: International Patient Decision Guide',
        description:
            'High-intent facelift authority page covering procedure planning, downtime, and cost comparison for medical tourism to Poland.',
        keywords: ['facelift poland', 'facelift europe cost', 'luxury plastic surgery europe'],
        summary:
            'This page supports high-volume facelift intent with detailed planning cues and links to comparative country-hub content.',
        linkedHubs: ['germany', 'usa'],
        decisionChecklist: [
            'Technique selection based on facial aging pattern, skin quality, and neck involvement.',
            'Expected downtime and social recovery horizon before work/travel commitments.',
            'Total pathway economics including anesthesia, recovery, and review schedule.',
        ],
        recoveryMilestones: [
            'Immediate swelling and bruising management in the first phase.',
            'Follow-up checkpoints for healing progress and scar care guidance.',
            'Return to normal routines based on individualized recovery trajectory.',
        ],
        primaryComparisonSlug: 'germany-vs-poland-plastic-surgery-cost',
    },
    rhinoplasty: {
        slug: 'rhinoplasty',
        name: 'Rhinoplasty',
        title: 'Rhinoplasty in Poland: Functional & Aesthetic Surgical Planning',
        description:
            'Rhinoplasty authority page for patients assessing facial surgery standards, travel logistics, and post-op timelines in Poland.',
        keywords: ['rhinoplasty poland', 'nose surgery europe', 'plastic surgery szczecin'],
        summary:
            'This page targets commercial rhinoplasty intent and routes users toward relevant country and city hub pathways.',
        linkedHubs: ['usa', 'poland'],
        decisionChecklist: [
            'Define aesthetic and functional priorities with realistic structural constraints.',
            'Compare open versus closed approach implications for recovery and visibility.',
            'Evaluate total pathway support including travel, swelling timeline, and check-ins.',
        ],
        recoveryMilestones: [
            'Immediate edema and airway comfort monitoring after surgery.',
            'Short-term healing checks with progressive swelling reduction.',
            'Longer-term shape refinement period with staged review expectations.',
        ],
        primaryComparisonSlug: 'is-plastic-surgery-in-poland-safe',
    },
    liposuction: {
        slug: 'liposuction',
        name: 'Liposuction',
        title: 'Liposuction in Poland: Evidence-Based Candidate & Recovery Guide',
        description:
            'Authority page for liposuction candidates comparing outcomes, downtime, and overall treatment value in Poland.',
        keywords: [
            'liposuction poland',
            'body contouring europe',
            'affordable cosmetic surgery europe',
        ],
        summary:
            'This page focuses on high-intent liposuction searches with practical planning for domestic and cross-border treatment.',
        linkedHubs: ['uk', 'poland'],
        decisionChecklist: [
            'Confirm candidate suitability by fat distribution pattern and skin elasticity.',
            'Assess area selection strategy and realistic contour expectations.',
            'Compare full treatment economics including compression and recovery support.',
        ],
        recoveryMilestones: [
            'Early compression and fluid-shift management phase.',
            'Mobility progression and contour stabilization checkpoints.',
            'Longer-term refinement period with adherence to recovery protocol.',
        ],
        primaryComparisonSlug: 'is-plastic-surgery-in-poland-safe',
    },
};

export const COMPARISON_PAGES: Record<ComparisonSlug, ComparisonPageConfig> = {
    'germany-vs-poland-plastic-surgery-cost': {
        slug: 'germany-vs-poland-plastic-surgery-cost',
        title: 'Germany vs Poland Plastic Surgery Cost: Full Comparison Guide',
        description:
            'Side-by-side comparison for German patients evaluating plastic surgery costs, planning models, and recovery pathways in Poland.',
        keywords: [
            'cost of plastic surgery germany vs poland',
            'plastic surgery in poland for germans',
            'german patients plastic surgery abroad',
        ],
        summary:
            'Comparison page for price structures, travel burden, and continuity planning between Germany and Poland.',
        linkedHubs: ['germany', 'poland'],
        keyFactors: [
            'How complete package scope differs from headline procedure-only pricing.',
            'How recovery stay length changes total cost and return-to-work timing.',
            'How follow-up structure affects continuity and risk management after return home.',
        ],
        actionPlan: [
            'Compare two like-for-like treatment plans with explicit inclusion lists.',
            'Validate downtime assumptions against your professional and travel constraints.',
            'Choose the pathway with clearer safety governance and post-op accountability.',
        ],
    },
    'uk-vs-poland-breast-augmentation': {
        slug: 'uk-vs-poland-breast-augmentation',
        title: 'UK vs Poland Breast Augmentation Cost & Pathway Comparison',
        description:
            'Comparison resource for UK patients considering breast augmentation abroad with transparent cost and logistics framing.',
        keywords: [
            'uk vs poland plastic surgery cost',
            'plastic surgery abroad from uk',
            'uk vs poland breast augmentation',
        ],
        summary:
            'Buyer-intent comparison for UK self-funded patients balancing surgery standards, budgets, and travel recovery.',
        linkedHubs: ['uk', 'poland'],
        keyFactors: [
            'Difference between quote-only pricing and full pathway inclusions for UK travelers.',
            'How recovery-stay assumptions impact true out-of-pocket cost and time away from work.',
            'How follow-up governance supports safer continuity after returning to the UK.',
        ],
        actionPlan: [
            'Request like-for-like treatment plans with explicit inclusions and exclusions.',
            'Validate downtime and return-flight timing against your personal obligations.',
            'Choose the pathway with clearer consent, safety checkpoints, and accountability.',
        ],
    },
    'usa-vs-europe-facelift-cost': {
        slug: 'usa-vs-europe-facelift-cost',
        title: 'USA vs Europe Facelift Cost: Travel Economics & Safety Planning',
        description:
            'High-intent comparison page for US patients evaluating facelift pricing and care pathways across Europe, including Poland.',
        keywords: [
            'us plastic surgery cost vs europe',
            'medical tourism europe',
            'usa vs europe facelift cost',
        ],
        summary:
            'Decision-stage content for long-haul patients comparing cost, logistics, and recovery constraints.',
        linkedHubs: ['usa', 'germany', 'poland'],
        keyFactors: [
            'How US pricing structures differ from Europe when full pathway costs are included.',
            'How long-haul travel and recovery duration influence real total expenditure.',
            'How post-op continuity planning impacts safety and outcome confidence after return.',
        ],
        actionPlan: [
            'Request equivalent procedure plans with inclusion-level detail across markets.',
            'Stress-test recovery assumptions against transatlantic travel and work obligations.',
            'Prioritize pathways with clear consent, follow-up governance, and escalation routes.',
        ],
    },
    'is-plastic-surgery-in-poland-safe': {
        slug: 'is-plastic-surgery-in-poland-safe',
        title: 'Is Plastic Surgery in Poland Safe? Standards, Risk & Selection Guide',
        description:
            'Safety-focused authority content for patients researching standards, surgeon selection, and informed-consent pathways in Poland.',
        keywords: [
            'is plastic surgery in poland safe',
            'plastic surgery poland safety',
            'medical tourism safety europe',
        ],
        summary:
            'Trust-building page addressing regulatory context, informed consent, and practical patient safety checks.',
        linkedHubs: ['germany', 'uk', 'usa', 'poland'],
        keyFactors: [
            'Surgeon qualifications, facility governance, and transparent candidacy criteria.',
            'Pre-op risk communication and documented informed-consent standards.',
            'Post-op monitoring plan, emergency pathways, and follow-up accountability.',
        ],
        actionPlan: [
            'Verify credentials and request procedure-specific risk briefing before booking.',
            'Confirm where surgery is performed and how immediate post-op care is managed.',
            'Choose providers with explicit follow-up timelines and clear escalation protocols.',
        ],
    },
};

/** @deprecated Use getLocationBySlugFromDb() */
export function getCityConfig(country: string, city: string): CityPageConfig | null {
    return CITY_PAGES[`${country}/${city}`] ?? null;
}

/** @deprecated Use getAllActiveLocationsFromDb() filtered by countryCode */
export function isSupportedCountry(country: string): country is CountrySlug {
    return country in COUNTRY_HUBS;
}

export function buildLocationMetadata(location: DbLocation, countrySlug?: CountrySlug): Metadata {
    const marketSlug = countrySlug ?? resolveCountryMarketSlug(location.countryCode) ?? null;
    const canonical = marketSlug
        ? `${SITE_URL}/${marketSlug}/${location.slug}`
        : `${SITE_URL}/locations/${location.slug}`;
    const title =
        location.metaTitle ??
        `${location.name} → Plastic Surgery in Poland | ${SEO_CONFIG.siteName}`;
    const description =
        location.metaDescription ??
        `${location.name} patient guide for treatment travel and procedure planning to ${SEO_CONFIG.clinic.address.addressLocality}.`;
    const keywords = location.seoKeywords ?? `${location.name.toLowerCase()}, plastic surgery poland`;

    return {
        title,
        description,
        keywords,
        alternates: {
            canonical,
            languages: marketSlug
                ? { 'x-default': `${SITE_URL}/${marketSlug}` }
                : { 'x-default': canonical },
        },
        openGraph: {
            type: 'article',
            url: canonical,
            title,
            description,
            siteName: SEO_CONFIG.siteName,
            images: [DEFAULT_SOCIAL_IMAGE],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [DEFAULT_SOCIAL_IMAGE.url],
        },
    };
}

/** @deprecated Use buildLocationMetadata(DbLocation) — fetched from DB */
export function buildCountryHubMetadata(country: CountrySlug): Metadata {
    const hub = COUNTRY_HUBS[country];
    const canonical = `${SITE_URL}/${hub.slug}`;

    const titleByCountry: Record<CountrySlug, string> = {
        germany: `Plastic Surgery in Poland for Germans | ${SEO_CONFIG.siteName}`,
        uk: `Plastic Surgery Abroad from UK | ${SEO_CONFIG.siteName}`,
        usa: `US Plastic Surgery Cost vs Europe | ${SEO_CONFIG.siteName}`,
        poland: `Luxury Plastic Surgery Poland | ${SEO_CONFIG.siteName}`,
    };

    const descriptionByCountry: Record<CountrySlug, string> = {
        germany:
            'Germany hub for German patients comparing plastic surgery in Poland, including cost differences, travel planning, and safety standards.',
        uk: 'UK hub for patients evaluating plastic surgery abroad with UK vs Poland cost context, recovery planning, and booking pathways.',
        usa: 'USA hub for long-haul medical tourism Europe decisions, focused on US plastic surgery cost vs Europe and continuity planning.',
        poland: `Poland hub for domestic authority on plastic surgery ${SEO_CONFIG.clinic.address.addressLocality} and luxury plastic surgery pathways with Warsaw and Poznań support routes.`,
    };

    return {
        title: titleByCountry[country],
        description: descriptionByCountry[country],
        keywords: hub.targetKeywords.join(', '),
        alternates: {
            canonical,
            languages: {
                'de-DE': `${SITE_URL}/germany`,
                'en-GB': `${SITE_URL}/uk`,
                'en-US': `${SITE_URL}/usa`,
                'pl-PL': `${SITE_URL}/poland`,
                'x-default': `${SITE_URL}/international`,
            },
        },
        openGraph: {
            type: 'website',
            url: canonical,
            title: titleByCountry[country],
            description: descriptionByCountry[country],
            locale: hub.languageTag.replace('-', '_'),
            siteName: SEO_CONFIG.siteName,
            images: [DEFAULT_SOCIAL_IMAGE],
        },
        twitter: {
            card: 'summary_large_image',
            title: titleByCountry[country],
            description: descriptionByCountry[country],
            images: [DEFAULT_SOCIAL_IMAGE.url],
        },
    };
}

/** @deprecated Use buildLocationMetadata(DbLocation) — fetched from DB */
export function buildCityPageMetadata(city: CityPageConfig): Metadata {
    const canonical = `${SITE_URL}/${city.countrySlug}/${city.slug}`;
    const country = COUNTRY_HUBS[city.countrySlug];

    return {
        title: `${city.cityName} → Plastic Surgery in Poland | ${SEO_CONFIG.siteName}`,
        description: `${city.cityName} city guide for treatment travel, airport routes, procedure planning, and local recovery logistics to ${SEO_CONFIG.clinic.address.addressLocality}.`,
        keywords: [city.targetKeyword, ...country.targetKeywords.slice(0, 2)].join(', '),
        alternates: {
            canonical,
            languages: {
                [country.languageTag]: canonical,
                'x-default': `${SITE_URL}/${city.countrySlug}`,
            },
        },
        openGraph: {
            type: 'article',
            url: canonical,
            title: `${city.cityName} → Plastic Surgery in Poland | ${SEO_CONFIG.siteName}`,
            description: `${city.cityName} patient guide with travel logistics, cost context, and city-specific FAQs.`,
            locale: country.languageTag.replace('-', '_'),
            siteName: SEO_CONFIG.siteName,
            images: [DEFAULT_SOCIAL_IMAGE],
        },
        twitter: {
            card: 'summary_large_image',
            title: `${city.cityName} → Plastic Surgery in Poland | ${SEO_CONFIG.siteName}`,
            description: `${city.cityName} patient guide with travel logistics, cost context, and city-specific FAQs.`,
            images: [DEFAULT_SOCIAL_IMAGE.url],
        },
    };
}

export function buildProcedureAuthorityMetadata(slug: ProcedureSlug): Metadata {
    const page = PROCEDURE_AUTHORITY_PAGES[slug];
    const canonical = `${SITE_URL}/${slug}`;

    return {
        title: `${page.title} | ${SEO_CONFIG.siteName}`,
        description: page.description,
        keywords: page.keywords.join(', '),
        alternates: {
            canonical,
            languages: { en: canonical, 'x-default': canonical },
        },
        openGraph: {
            type: 'article',
            url: canonical,
            title: `${page.title} | ${SEO_CONFIG.siteName}`,
            description: page.description,
            locale: 'en_US',
            siteName: SEO_CONFIG.siteName,
            images: [DEFAULT_SOCIAL_IMAGE],
        },
        twitter: {
            card: 'summary_large_image',
            title: `${page.title} | ${SEO_CONFIG.siteName}`,
            description: page.description,
            images: [DEFAULT_SOCIAL_IMAGE.url],
        },
    };
}

export function buildComparisonMetadata(slug: ComparisonSlug): Metadata {
    const page = COMPARISON_PAGES[slug];
    const canonical = `${SITE_URL}/${slug}`;

    return {
        title: `${page.title} | ${SEO_CONFIG.siteName}`,
        description: page.description,
        keywords: page.keywords.join(', '),
        alternates: {
            canonical,
            languages: { en: canonical, 'x-default': canonical },
        },
        openGraph: {
            type: 'article',
            url: canonical,
            title: `${page.title} | ${SEO_CONFIG.siteName}`,
            description: page.description,
            locale: 'en_US',
            siteName: SEO_CONFIG.siteName,
            images: [DEFAULT_SOCIAL_IMAGE],
        },
        twitter: {
            card: 'summary_large_image',
            title: `${page.title} | ${SEO_CONFIG.siteName}`,
            description: page.description,
            images: [DEFAULT_SOCIAL_IMAGE.url],
        },
    };
}

export interface GeoSitemapEntry {
    path: string;
    priority: string;
    changefreq: 'daily' | 'weekly' | 'monthly';
}

/**
 * Country-market city + authority URLs for the international sitemap.
 * Uses filesystem-aligned routes (`/germany/berlin`), not ISO paths (`/de/berlin`).
 */
export async function getGeoAuthoritySitemapEntriesFromDb(): Promise<GeoSitemapEntry[]> {
    const { getCompleteInternationalSitemapEntries } = await import('@/lib/countryMarketSitemap');
    return getCompleteInternationalSitemapEntries();
}

/** @deprecated Use getCompleteInternationalSitemapEntries() from countryMarketSitemap */
export function getGeoAuthoritySitemapEntries(): GeoSitemapEntry[] {
    const entries: GeoSitemapEntry[] = [];

    for (const hub of Object.values(COUNTRY_HUBS)) {
        entries.push({ path: `/${hub.slug}`, priority: '0.96', changefreq: 'daily' });

        for (const city of hub.cityLinks) {
            entries.push({
                path: `/${hub.slug}/${city.slug}`,
                priority: '0.9',
                changefreq: 'weekly',
            });
        }
    }

    for (const page of Object.values(PROCEDURE_AUTHORITY_PAGES)) {
        entries.push({ path: `/${page.slug}`, priority: '0.95', changefreq: 'weekly' });
    }

    for (const page of Object.values(COMPARISON_PAGES)) {
        entries.push({ path: `/${page.slug}`, priority: '0.93', changefreq: 'weekly' });
    }

    return entries;
}
