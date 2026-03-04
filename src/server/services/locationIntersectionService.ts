import { query } from '@/db/drizzle';
import { getActiveStaffBySlug, type StaffProfileRow } from '@/server/services/staffPublicService';
import { listStaffInService } from '@/server/services/staffService';
import {
    enqueueLocationAiGeneration,
    generateNewsLocationFallback,
    generateStaffLocationFallback,
} from '@/server/services/locationAiContentService';

export interface LocationRow {
    id: number;
    name: string;
    slug: string;
    type: 'city' | 'region' | 'country' | 'metro_area' | 'district';
    country: string;
    country_code: string;
    region: string | null;
    region_code: string | null;
    distance_from_clinic_km: number | null;
    parking_info: string | null;
    public_transport_info: string | null;
    accommodation_info: string | null;
    nearby_landmarks: string[] | null;
    meta_title: string | null;
    meta_description: string | null;
    seo_keywords: string | null;
}

export interface IntersectionContentRow {
    id: number;
    title_variant: string | null;
    description_variant: string | null;
    content_variant: string | null;
    schema_markup: unknown;
    ai_generated_content: string | null;
    ai_content_status: string;
    canonical_url: string | null;
    is_canonical: number;
    local_testimonial_ids: unknown;
}

export interface LocationFaqRow {
    question: string;
    answer: string;
    speakable_text: string | null;
    category: string | null;
}

export interface LocationTestimonialRow {
    id: number;
    patient_name: string;
    patient_location: string | null;
    procedure_name: string | null;
    content: string;
    rating: number | null;
    published_at: string | null;
    travel_distance_km: number | null;
}

export interface StaffAvailabilityRow {
    day_of_week: number;
    start_time: string;
    end_time: string;
}

export interface NewsRow {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    image_url: string | null;
    image_alt: string | null;
    published_at: string | null;
}

function normalizeLang(locale?: string): 'pl' | 'en' | 'de' {
    const value = (locale || 'pl').toLowerCase();
    if (value === 'en' || value === 'de') return value;
    return 'pl';
}

function parseNumberArray(input: unknown): number[] {
    if (!input) return [];
    if (Array.isArray(input)) {
        return input.map((item) => Number(item)).filter((item) => Number.isFinite(item));
    }

    if (typeof input === 'string') {
        try {
            const parsed = JSON.parse(input);
            if (Array.isArray(parsed)) {
                return parsed.map((item) => Number(item)).filter((item) => Number.isFinite(item));
            }
        } catch {
            return [];
        }
    }

    return [];
}

export async function getLocationBySlug(slug: string): Promise<LocationRow | null> {
    const { rows } = await query<LocationRow>(
        `SELECT id, name, slug, type, country, country_code, region, region_code,
                distance_from_clinic_km, parking_info, public_transport_info,
                accommodation_info, nearby_landmarks, meta_title, meta_description, seo_keywords
         FROM locations
         WHERE slug = $1 AND is_active = 1
         LIMIT 1`,
        [slug]
    );

    return rows[0] ?? null;
}

export async function getIntersectionContent(
    entityType: 'procedure' | 'staff' | 'news',
    entityId: number,
    locationId: number,
    locale?: string
): Promise<IntersectionContentRow | null> {
    const lang = normalizeLang(locale);

    const { rows } = await query<IntersectionContentRow>(
        `SELECT
                cl.id,
                COALESCE(tt.value, cl.title_variant) AS title_variant,
                COALESCE(td.value, cl.description_variant) AS description_variant,
                COALESCE(tc.value, cl.content_variant) AS content_variant,
                cl.schema_markup,
                ai_generated_content, ai_content_status, canonical_url, is_canonical,
                local_testimonial_ids
         FROM content_locations cl
         LEFT JOIN content_translations tt
           ON tt.entity_type = 'content_locations'
          AND tt.entity_id = cl.id
          AND tt.field_name = 'title_variant'
          AND tt.lang = $4
         LEFT JOIN content_translations td
           ON td.entity_type = 'content_locations'
          AND td.entity_id = cl.id
          AND td.field_name = 'description_variant'
          AND td.lang = $4
         LEFT JOIN content_translations tc
           ON tc.entity_type = 'content_locations'
          AND tc.entity_id = cl.id
          AND tc.field_name = 'content_variant'
          AND tc.lang = $4
         WHERE cl.entity_type = $1 AND cl.entity_id = $2 AND cl.location_id = $3
         LIMIT 1`,
        [entityType, entityId, locationId, lang]
    );

    return rows[0] ?? null;
}

export async function getLocationFaqs(
    locationId: number,
    entityType: 'staff' | 'news' | 'procedure' | 'service',
    entityId: number,
    locale?: string
): Promise<LocationFaqRow[]> {
    const lang = normalizeLang(locale);

    const { rows } = await query<LocationFaqRow>(
        `SELECT
            COALESCE(
                CASE WHEN $4 = 'en' THEN question_en WHEN $4 = 'de' THEN question_de END,
                question
            ) AS question,
            COALESCE(
                CASE WHEN $4 = 'en' THEN answer_en WHEN $4 = 'de' THEN answer_de END,
                answer
            ) AS answer,
            speakable_text,
            category
         FROM location_faqs
         WHERE location_id = $1
           AND entity_type = $2
           AND entity_id = $3
           AND is_published = 1
         ORDER BY order_index ASC, created_at ASC`,
        [locationId, entityType, entityId, lang]
    );

    return rows;
}

export async function getLocationTestimonials(
    locationId: number,
    locale?: string,
    testimonialIds?: number[],
    limit: number = 6
): Promise<LocationTestimonialRow[]> {
    const lang = normalizeLang(locale);
    const ids = (testimonialIds || []).filter((value) => Number.isFinite(value));

    if (ids.length > 0) {
        const placeholders = ids.map((_, index) => `$${index + 3}`).join(', ');
        const { rows } = await query<LocationTestimonialRow>(
            `SELECT
                id,
                patient_name,
                patient_location,
                procedure_name,
                COALESCE(
                    CASE WHEN $2 = 'en' THEN content_en WHEN $2 = 'de' THEN content_de END,
                    content
                ) AS content,
                rating,
                published_at,
                travel_distance_km
             FROM location_testimonials
             WHERE location_id = $1
               AND is_published = 1
               AND id IN (${placeholders})
             ORDER BY published_at DESC NULLS LAST, created_at DESC
             LIMIT $${ids.length + 3}`,
            [locationId, lang, ...ids, limit]
        );

        return rows;
    }

    const { rows } = await query<LocationTestimonialRow>(
        `SELECT
            id,
            patient_name,
            patient_location,
            procedure_name,
            COALESCE(
                CASE WHEN $2 = 'en' THEN content_en WHEN $2 = 'de' THEN content_de END,
                content
            ) AS content,
            rating,
            published_at,
            travel_distance_km
         FROM location_testimonials
         WHERE location_id = $1
           AND is_published = 1
         ORDER BY published_at DESC NULLS LAST, created_at DESC
         LIMIT $3`,
        [locationId, lang, limit]
    );

    return rows;
}

export async function getStaffLocationIntersection(
    staffSlug: string,
    locationSlug: string,
    locale?: string
): Promise<{
    staff: StaffProfileRow;
    location: LocationRow;
    contentLocation: IntersectionContentRow | null;
    faqs: LocationFaqRow[];
    testimonials: LocationTestimonialRow[];
    availability: StaffAvailabilityRow[];
    locationAwareBio: string;
} | null> {
    const [staff, location] = await Promise.all([
        getActiveStaffBySlug(staffSlug, locale),
        getLocationBySlug(locationSlug),
    ]);

    if (!staff || !location) {
        return null;
    }

    const { rows: mapped } = await query<{ is_mapped: boolean }>(
        `SELECT EXISTS(
            SELECT 1
            FROM staff_locations
            WHERE staff_id = $1 AND location_id = $2 AND is_active = 1
            UNION
            SELECT 1
            FROM content_locations
            WHERE entity_type = 'staff' AND entity_id = $1 AND location_id = $2
        ) AS is_mapped`,
        [staff.id, location.id]
    );

    if (!mapped[0]?.is_mapped) {
        return null;
    }

    const [contentLocation, faqs, availability] = await Promise.all([
        getIntersectionContent('staff', staff.id, location.id, locale),
        getLocationFaqs(location.id, 'staff', staff.id, locale),
        query<StaffAvailabilityRow>(
            `SELECT day_of_week, start_time, end_time
             FROM staff_calendar
             WHERE staff_id = $1
             ORDER BY day_of_week ASC, start_time ASC`,
            [staff.id]
        ).then((result) => result.rows),
    ]);

    const testimonialIds = parseNumberArray(contentLocation?.local_testimonial_ids);
    const testimonials = await getLocationTestimonials(location.id, locale, testimonialIds, 4);

    const locationAwareBio =
        contentLocation?.ai_generated_content?.trim() ||
        contentLocation?.content_variant?.trim() ||
        generateStaffLocationFallback({
            staffName: staff.name,
            title: staff.title,
            specialization: staff.specialization,
            locationName: location.name,
            country: location.country,
        });

    if (!contentLocation?.ai_generated_content) {
        await enqueueLocationAiGeneration({
            entityType: 'staff',
            entityId: staff.id,
            locationId: location.id,
            taskType: 'staff_location_description',
            promptTemplate:
                'Create a medically accurate, localized physician profile introduction focused on travel context, safety, and consultation readiness.',
            customInstructions: `Doctor: ${staff.name}; location: ${location.name}; language: ${normalizeLang(locale)}`,
            priority: 7,
        });
    }

    return {
        staff,
        location,
        contentLocation,
        faqs,
        testimonials,
        availability,
        locationAwareBio,
    };
}

export async function getNewsBySlug(slug: string): Promise<NewsRow | null> {
    const { rows } = await query<NewsRow>(
        `SELECT id, title, slug, excerpt, content, image_url, image_alt, published_at
         FROM news
         WHERE is_published = 1 AND slug = $1
         LIMIT 1`,
        [slug]
    );

    return rows[0] ?? null;
}

export async function getBlogLocationIntersection(
    articleSlug: string,
    locationSlug: string,
    locale?: string
): Promise<{
    article: NewsRow;
    location: LocationRow;
    contentLocation: IntersectionContentRow;
    faqs: LocationFaqRow[];
    testimonials: LocationTestimonialRow[];
    localizedIntro: string;
} | null> {
    const [article, location] = await Promise.all([
        getNewsBySlug(articleSlug),
        getLocationBySlug(locationSlug),
    ]);

    if (!article || !location) {
        return null;
    }

    const contentLocation = await getIntersectionContent('news', article.id, location.id, locale);

    if (!contentLocation) {
        return null;
    }

    const [faqs, testimonials] = await Promise.all([
        getLocationFaqs(location.id, 'news', article.id, locale),
        getLocationTestimonials(location.id, locale, undefined, 3),
    ]);

    const localizedIntro =
        contentLocation.ai_generated_content?.trim() ||
        contentLocation.content_variant?.trim() ||
        generateNewsLocationFallback({
            articleTitle: article.title,
            locationName: location.name,
            country: location.country,
        });

    if (!contentLocation.ai_generated_content) {
        await enqueueLocationAiGeneration({
            entityType: 'news',
            entityId: article.id,
            locationId: location.id,
            taskType: 'news_location_intro',
            promptTemplate:
                'Create a concise, medically accurate localized intro for a health article with E-E-A-T and compliance-friendly tone.',
            customInstructions: `Article: ${article.title}; location: ${location.name}; language: ${normalizeLang(locale)}`,
            priority: 6,
        });
    }

    return {
        article,
        location,
        contentLocation,
        faqs,
        testimonials,
        localizedIntro,
    };
}

export async function getLocationHubData(
    locationSlug: string,
    locale?: string
): Promise<{
    location: LocationRow;
    procedures: Array<{ id: number; name: string; slug: string; description: string | null }>;
    staff: StaffProfileRow[];
    articles: Array<{ id: number; title: string; slug: string; excerpt: string | null }>;
    testimonials: LocationTestimonialRow[];
    faqs: LocationFaqRow[];
} | null> {
    const location = await getLocationBySlug(locationSlug);

    if (!location) {
        return null;
    }

    const [proceduresResult, staffIdResult, articlesResult, testimonials, faqs] = await Promise.all(
        [
            query<{ id: number; name: string; slug: string; description: string | null }>(
                `SELECT DISTINCT p.id, p.name, p.slug, p.description
             FROM procedures p
             JOIN content_locations cl
               ON cl.entity_type = 'procedure'
              AND cl.entity_id = p.id
              AND cl.location_id = $1
             WHERE p.is_active = 1
             ORDER BY p.order_index ASC, p.name ASC
             LIMIT 50`,
                [location.id]
            ),
            query<{ id: number }>(
                `SELECT DISTINCT s.id
             FROM staff s
             WHERE s.is_active = 1
               AND (
                    EXISTS (
                        SELECT 1
                        FROM staff_locations sl
                        WHERE sl.staff_id = s.id
                          AND sl.location_id = $1
                          AND sl.is_active = 1
                    )
                    OR EXISTS (
                        SELECT 1
                        FROM content_locations cl
                        WHERE cl.entity_type = 'staff'
                          AND cl.entity_id = s.id
                          AND cl.location_id = $1
                    )
               )
             ORDER BY s.order_index ASC, s.name ASC
             LIMIT 50`,
                [location.id]
            ),
            query<{ id: number; title: string; slug: string; excerpt: string | null }>(
                `SELECT DISTINCT n.id, n.title, n.slug, n.excerpt
             FROM news n
             JOIN content_locations cl
               ON cl.entity_type = 'news'
              AND cl.entity_id = n.id
              AND cl.location_id = $1
             WHERE n.is_published = 1
             ORDER BY n.published_at DESC NULLS LAST, n.updated_at DESC
             LIMIT 50`,
                [location.id]
            ),
            getLocationTestimonials(location.id, locale, undefined, 6),
            query<LocationFaqRow>(
                `SELECT
                COALESCE(
                    CASE WHEN $2 = 'en' THEN question_en WHEN $2 = 'de' THEN question_de END,
                    question
                ) AS question,
                COALESCE(
                    CASE WHEN $2 = 'en' THEN answer_en WHEN $2 = 'de' THEN answer_de END,
                    answer
                ) AS answer,
                speakable_text,
                category
             FROM location_faqs
             WHERE location_id = $1
               AND is_published = 1
             ORDER BY order_index ASC, created_at ASC
             LIMIT 12`,
                [location.id, normalizeLang(locale)]
            ).then((result) => result.rows),
        ]
    );

    const translatedStaff = await listStaffInService({
        activeOnly: true,
        lang: normalizeLang(locale) === 'pl' ? undefined : normalizeLang(locale),
    });

    const locationStaffIds = new Set(staffIdResult.rows.map((row) => Number(row.id)));
    const staff = translatedStaff.filter((item) =>
        locationStaffIds.has(Number(item.id))
    ) as StaffProfileRow[];

    return {
        location,
        procedures: proceduresResult.rows,
        staff,
        articles: articlesResult.rows,
        testimonials,
        faqs,
    };
}
