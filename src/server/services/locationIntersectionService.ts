import { db } from '@/db/drizzle';
import {
    contentLocations,
    contentTranslations,
    doctorProcedureLandingPages,
    locationFaqs,
    locations,
    locationTestimonials,
    news,
    procedures,
    staff,
    staffCalendar,
    staffLocations,
} from '@/db/schema';
import { getActiveStaffBySlug, type StaffProfileRow } from '@/server/services/staffPublicService';
import { listStaffInService } from '@/server/services/staffService';
import {
    enqueueLocationAiGeneration,
    generateNewsLocationFallback,
    generateStaffLocationFallback,
} from '@/server/services/locationAiContentService';
import { alias } from 'drizzle-orm/pg-core';
import { and, asc, desc, eq, inArray, isNotNull, or, sql } from 'drizzle-orm';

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
    ai_content_status: string | null;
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

function parseStringArray(input: unknown): string[] | null {
    if (!input) return null;

    if (Array.isArray(input)) {
        const values = input.filter((item): item is string => typeof item === 'string');
        return values.length > 0 ? values : null;
    }

    if (typeof input === 'string') {
        try {
            const parsed = JSON.parse(input);
            if (Array.isArray(parsed)) {
                const values = parsed.filter((item): item is string => typeof item === 'string');
                return values.length > 0 ? values : null;
            }
        } catch {
            return null;
        }
    }

    return null;
}

export async function getLocationBySlug(slug: string): Promise<LocationRow | null> {
    const rows = await db
        .select({
            id: locations.id,
            name: locations.name,
            slug: locations.slug,
            type: locations.type,
            country: locations.country,
            country_code: locations.countryCode,
            region: locations.region,
            region_code: locations.regionCode,
            distance_from_clinic_km: locations.distanceFromClinicKm,
            parking_info: locations.parkingInfo,
            public_transport_info: locations.publicTransportInfo,
            accommodation_info: locations.accommodationInfo,
            nearby_landmarks_raw: locations.nearbyLandmarks,
            meta_title: locations.metaTitle,
            meta_description: locations.metaDescription,
            seo_keywords: locations.seoKeywords,
        })
        .from(locations)
        .where(and(eq(locations.slug, slug), eq(locations.isActive, 1)))
        .limit(1);

    const row = rows[0];
    if (!row) {
        return null;
    }

    return {
        ...row,
        nearby_landmarks: parseStringArray(row.nearby_landmarks_raw),
    };
}

export async function getIntersectionContent(
    entityType: 'procedure' | 'staff' | 'news',
    entityId: number,
    locationId: number,
    locale?: string
): Promise<IntersectionContentRow | null> {
    const lang = normalizeLang(locale);
    const tt = alias(contentTranslations, 'tt');
    const td = alias(contentTranslations, 'td');
    const tc = alias(contentTranslations, 'tc');

    const rows = await db
        .select({
            id: contentLocations.id,
            title_variant: sql<
                string | null
            >`COALESCE(${tt.value}, ${contentLocations.titleVariant})`,
            description_variant: sql<
                string | null
            >`COALESCE(${td.value}, ${contentLocations.descriptionVariant})`,
            content_variant: sql<
                string | null
            >`COALESCE(${tc.value}, ${contentLocations.contentVariant})`,
            schema_markup: contentLocations.schemaMarkup,
            ai_generated_content: contentLocations.aiGeneratedContent,
            ai_content_status: contentLocations.aiContentStatus,
            canonical_url: contentLocations.canonicalUrl,
            is_canonical: contentLocations.isCanonical,
            local_testimonial_ids: contentLocations.localTestimonialIds,
        })
        .from(contentLocations)
        .leftJoin(
            tt,
            and(
                eq(tt.entityType, 'content_locations'),
                eq(tt.entityId, contentLocations.id),
                eq(tt.fieldName, 'title_variant'),
                eq(tt.lang, lang)
            )
        )
        .leftJoin(
            td,
            and(
                eq(td.entityType, 'content_locations'),
                eq(td.entityId, contentLocations.id),
                eq(td.fieldName, 'description_variant'),
                eq(td.lang, lang)
            )
        )
        .leftJoin(
            tc,
            and(
                eq(tc.entityType, 'content_locations'),
                eq(tc.entityId, contentLocations.id),
                eq(tc.fieldName, 'content_variant'),
                eq(tc.lang, lang)
            )
        )
        .where(
            and(
                eq(contentLocations.entityType, entityType),
                eq(contentLocations.entityId, entityId),
                eq(contentLocations.locationId, locationId)
            )
        )
        .limit(1);

    return rows[0] ?? null;
}

export async function getLocationFaqs(
    locationId: number,
    entityType: 'staff' | 'news' | 'procedure' | 'service',
    entityId: number,
    locale?: string
): Promise<LocationFaqRow[]> {
    const lang = normalizeLang(locale);

    const rows = await db
        .select({
            question: sql<string>`COALESCE(CASE WHEN ${lang} = 'en' THEN ${locationFaqs.questionEn} WHEN ${lang} = 'de' THEN ${locationFaqs.questionDe} END, ${locationFaqs.question})`,
            answer: sql<string>`COALESCE(CASE WHEN ${lang} = 'en' THEN ${locationFaqs.answerEn} WHEN ${lang} = 'de' THEN ${locationFaqs.answerDe} END, ${locationFaqs.answer})`,
            speakable_text: locationFaqs.speakableText,
            category: locationFaqs.category,
        })
        .from(locationFaqs)
        .where(
            and(
                eq(locationFaqs.locationId, locationId),
                eq(locationFaqs.entityType, entityType),
                eq(locationFaqs.entityId, entityId),
                eq(locationFaqs.isPublished, 1)
            )
        )
        .orderBy(asc(locationFaqs.orderIndex), asc(locationFaqs.createdAt));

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
        const rows = await db
            .select({
                id: locationTestimonials.id,
                patient_name: locationTestimonials.patientName,
                patient_location: locationTestimonials.patientLocation,
                procedure_name: locationTestimonials.procedureName,
                content: sql<string>`COALESCE(CASE WHEN ${lang} = 'en' THEN ${locationTestimonials.contentEn} WHEN ${lang} = 'de' THEN ${locationTestimonials.contentDe} END, ${locationTestimonials.content})`,
                rating: locationTestimonials.rating,
                published_at: sql<string | null>`${locationTestimonials.publishedAt}::text`,
                travel_distance_km: locationTestimonials.travelDistanceKm,
            })
            .from(locationTestimonials)
            .where(
                and(
                    eq(locationTestimonials.locationId, locationId),
                    eq(locationTestimonials.isPublished, 1),
                    inArray(locationTestimonials.id, ids)
                )
            )
            .orderBy(
                sql`${locationTestimonials.publishedAt} DESC NULLS LAST`,
                desc(locationTestimonials.createdAt)
            )
            .limit(limit);

        return rows;
    }

    const rows = await db
        .select({
            id: locationTestimonials.id,
            patient_name: locationTestimonials.patientName,
            patient_location: locationTestimonials.patientLocation,
            procedure_name: locationTestimonials.procedureName,
            content: sql<string>`COALESCE(CASE WHEN ${lang} = 'en' THEN ${locationTestimonials.contentEn} WHEN ${lang} = 'de' THEN ${locationTestimonials.contentDe} END, ${locationTestimonials.content})`,
            rating: locationTestimonials.rating,
            published_at: sql<string | null>`${locationTestimonials.publishedAt}::text`,
            travel_distance_km: locationTestimonials.travelDistanceKm,
        })
        .from(locationTestimonials)
        .where(
            and(
                eq(locationTestimonials.locationId, locationId),
                eq(locationTestimonials.isPublished, 1)
            )
        )
        .orderBy(
            sql`${locationTestimonials.publishedAt} DESC NULLS LAST`,
            desc(locationTestimonials.createdAt)
        )
        .limit(limit);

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

    const [staffLocationMapping, contentLocationMapping] = await Promise.all([
        db
            .select({ id: staffLocations.id })
            .from(staffLocations)
            .where(
                and(
                    eq(staffLocations.staffId, staff.id),
                    eq(staffLocations.locationId, location.id),
                    eq(staffLocations.isActive, 1)
                )
            )
            .limit(1),
        db
            .select({ id: contentLocations.id })
            .from(contentLocations)
            .where(
                and(
                    eq(contentLocations.entityType, 'staff'),
                    eq(contentLocations.entityId, staff.id),
                    eq(contentLocations.locationId, location.id)
                )
            )
            .limit(1),
    ]);

    if (!staffLocationMapping[0] && !contentLocationMapping[0]) {
        return null;
    }

    const [contentLocation, faqs, availability] = await Promise.all([
        getIntersectionContent('staff', staff.id, location.id, locale),
        getLocationFaqs(location.id, 'staff', staff.id, locale),
        db
            .select({
                day_of_week: staffCalendar.dayOfWeek,
                start_time: staffCalendar.startTime,
                end_time: staffCalendar.endTime,
            })
            .from(staffCalendar)
            .where(eq(staffCalendar.staffId, staff.id))
            .orderBy(asc(staffCalendar.dayOfWeek), asc(staffCalendar.startTime)),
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
    const rows = await db
        .select({
            id: news.id,
            title: news.title,
            slug: news.slug,
            excerpt: news.excerpt,
            content: news.content,
            image_url: news.imageUrl,
            image_alt: news.imageAlt,
            published_at: sql<string | null>`${news.publishedAt}::text`,
        })
        .from(news)
        .where(and(eq(news.isPublished, 1), eq(news.slug, slug)))
        .limit(1);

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

export interface DoctorProcedureLandingPageRow {
    id: number;
    page_slug: string;
    title_variant: string | null;
    description_variant: string | null;
    h1_override: string | null;
    focus_keywords: string | null;
    canonical_url: string | null;
    schema_markup: unknown;
    ai_generated_content: string | null;
    ai_content_status: string | null;
    linked_news_ids: unknown;
}

export async function getDoctorProcedureLandingPage(
    locationSlug: string,
    pageSlug: string,
    locale?: string
): Promise<{
    landing: DoctorProcedureLandingPageRow;
    location: LocationRow;
    staffProfile: StaffProfileRow;
    procedure: {
        id: number;
        name: string;
        slug: string;
        description: string | null;
        detailed_description: string | null;
        image_url: string | null;
        category: string | null;
        seo_keywords: string | null;
        preparations: string | null;
        recovery_time: string | null;
        contraindications: string | null;
        created_at: Date;
        updated_at: Date;
    };
    faqs: LocationFaqRow[];
    testimonials: LocationTestimonialRow[];
    linkedNews: Array<{ id: number; title: string; slug: string; excerpt: string | null }>;
    displayBio: string;
} | null> {
    const location = await getLocationBySlug(locationSlug);
    if (!location) return null;

    const rows = await db
        .select({
            id: doctorProcedureLandingPages.id,
            page_slug: doctorProcedureLandingPages.pageSlug,
            staff_id: doctorProcedureLandingPages.staffId,
            procedure_id: doctorProcedureLandingPages.procedureId,
            title_variant: doctorProcedureLandingPages.titleVariant,
            description_variant: doctorProcedureLandingPages.descriptionVariant,
            h1_override: doctorProcedureLandingPages.h1Override,
            focus_keywords: doctorProcedureLandingPages.focusKeywords,
            canonical_url: doctorProcedureLandingPages.canonicalUrl,
            schema_markup: doctorProcedureLandingPages.schemaMarkup,
            ai_generated_content: doctorProcedureLandingPages.aiGeneratedContent,
            ai_content_status: doctorProcedureLandingPages.aiContentStatus,
            linked_news_ids: doctorProcedureLandingPages.linkedNewsIds,
        })
        .from(doctorProcedureLandingPages)
        .where(
            and(
                eq(doctorProcedureLandingPages.locationId, location.id),
                eq(doctorProcedureLandingPages.pageSlug, pageSlug),
                eq(doctorProcedureLandingPages.isPublished, 1),
                eq(doctorProcedureLandingPages.isDeleted, 0)
            )
        )
        .limit(1);

    const row = rows[0];
    if (!row) return null;

    const [procedureRows, staffProfile] = await Promise.all([
        db
            .select({
                id: procedures.id,
                name: procedures.name,
                slug: procedures.slug,
                description: procedures.description,
                detailed_description: procedures.detailedDescription,
                image_url: procedures.imageUrl,
                category: procedures.category,
                seo_keywords: procedures.seoKeywords,
                preparations: procedures.preparations,
                recovery_time: procedures.recoveryTime,
                contraindications: procedures.contraindications,
                created_at: procedures.createdAt,
                updated_at: procedures.updatedAt,
            })
            .from(procedures)
            .where(and(eq(procedures.id, row.procedure_id), eq(procedures.isActive, 1)))
            .limit(1),
        getActiveStaffBySlug(
            (
                await db
                    .select({ slug: staff.slug })
                    .from(staff)
                    .where(eq(staff.id, row.staff_id))
                    .limit(1)
            )[0]?.slug ?? '',
            locale
        ),
    ]);

    const procedure = procedureRows[0];
    if (!procedure || !staffProfile) return null;

    const newsIds = parseNumberArray(row.linked_news_ids);

    const [faqs, testimonials, linkedNews] = await Promise.all([
        getLocationFaqs(location.id, 'procedure', procedure.id, locale),
        getLocationTestimonials(location.id, locale, undefined, 4),
        newsIds.length > 0
            ? db
                  .select({
                      id: news.id,
                      title: news.title,
                      slug: news.slug,
                      excerpt: news.excerpt,
                  })
                  .from(news)
                  .where(and(eq(news.isPublished, 1), inArray(news.id, newsIds)))
                  .orderBy(sql`${news.publishedAt} DESC NULLS LAST`)
                  .limit(5)
            : Promise.resolve([]),
    ]);

    const displayBio =
        row.ai_generated_content?.trim() ||
        generateDoctorProcedureLandingFallback({
            staffName: staffProfile.name,
            title: staffProfile.title,
            specialization: staffProfile.specialization,
            procedureName: procedure.name,
            locationName: location.name,
            country: location.country,
        });

    if (!row.ai_generated_content) {
        await enqueueLocationAiGeneration({
            entityType: 'staff',
            entityId: staffProfile.id,
            locationId: location.id,
            taskType: 'doctor_procedure_location_description',
            promptTemplate:
                'Create a medically accurate, localized bio for a doctor performing a specific procedure, focused on travel context, consultation safety, and expected outcomes for patients from the given region.',
            customInstructions: `Doctor: ${staffProfile.name}; procedure: ${procedure.name}; location: ${location.name}; language: ${normalizeLang(locale)}`,
            priority: 8,
        });
    }

    const landing: DoctorProcedureLandingPageRow = {
        id: row.id,
        page_slug: row.page_slug,
        title_variant: row.title_variant,
        description_variant: row.description_variant,
        h1_override: row.h1_override,
        focus_keywords: row.focus_keywords,
        canonical_url: row.canonical_url,
        schema_markup: row.schema_markup,
        ai_generated_content: row.ai_generated_content,
        ai_content_status: row.ai_content_status,
        linked_news_ids: row.linked_news_ids,
    };

    return { landing, location, staffProfile, procedure, faqs, testimonials, linkedNews, displayBio };
}

export function generateDoctorProcedureLandingFallback(input: {
    staffName: string;
    title?: string | null;
    specialization?: string | null;
    procedureName: string;
    locationName: string;
    country: string;
}): string {
    const role = input.title || input.specialization || 'specjalista';
    return [
        `${input.staffName} — ${role} — przeprowadza zabieg ${input.procedureName} dla pacjentów przyjeżdżających z ${input.locationName} (${input.country}).`,
        'Każda kwalifikacja opiera się na indywidualnej konsultacji i aktualnych standardach medycznych.',
        'Art Medical Center zapewnia pełne wsparcie podróżujących pacjentów: od konsultacji zdalnej, przez bezpieczny pobyt, po kompleksową rekonwalescencję.',
    ].join(' ');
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
            db
                .selectDistinct({
                    id: procedures.id,
                    name: procedures.name,
                    slug: procedures.slug,
                    description: procedures.description,
                })
                .from(procedures)
                .innerJoin(
                    contentLocations,
                    and(
                        eq(contentLocations.entityType, 'procedure'),
                        eq(contentLocations.entityId, procedures.id),
                        eq(contentLocations.locationId, location.id)
                    )
                )
                .where(eq(procedures.isActive, 1))
                .orderBy(asc(procedures.orderIndex), asc(procedures.name))
                .limit(50),
            db
                .selectDistinct({ id: staff.id })
                .from(staff)
                .leftJoin(
                    staffLocations,
                    and(
                        eq(staffLocations.staffId, staff.id),
                        eq(staffLocations.locationId, location.id),
                        eq(staffLocations.isActive, 1)
                    )
                )
                .leftJoin(
                    contentLocations,
                    and(
                        eq(contentLocations.entityType, 'staff'),
                        eq(contentLocations.entityId, staff.id),
                        eq(contentLocations.locationId, location.id)
                    )
                )
                .where(
                    and(
                        eq(staff.isActive, 1),
                        or(isNotNull(staffLocations.id), isNotNull(contentLocations.id))
                    )
                )
                .orderBy(asc(staff.orderIndex), asc(staff.name))
                .limit(50),
            db
                .selectDistinct({
                    id: news.id,
                    title: news.title,
                    slug: news.slug,
                    excerpt: news.excerpt,
                })
                .from(news)
                .innerJoin(
                    contentLocations,
                    and(
                        eq(contentLocations.entityType, 'news'),
                        eq(contentLocations.entityId, news.id),
                        eq(contentLocations.locationId, location.id)
                    )
                )
                .where(eq(news.isPublished, 1))
                .orderBy(sql`${news.publishedAt} DESC NULLS LAST`, desc(news.updatedAt))
                .limit(50),
            getLocationTestimonials(location.id, locale, undefined, 6),
            db
                .select({
                    question: sql<string>`COALESCE(CASE WHEN ${normalizeLang(locale)} = 'en' THEN ${locationFaqs.questionEn} WHEN ${normalizeLang(locale)} = 'de' THEN ${locationFaqs.questionDe} END, ${locationFaqs.question})`,
                    answer: sql<string>`COALESCE(CASE WHEN ${normalizeLang(locale)} = 'en' THEN ${locationFaqs.answerEn} WHEN ${normalizeLang(locale)} = 'de' THEN ${locationFaqs.answerDe} END, ${locationFaqs.answer})`,
                    speakable_text: locationFaqs.speakableText,
                    category: locationFaqs.category,
                })
                .from(locationFaqs)
                .where(
                    and(eq(locationFaqs.locationId, location.id), eq(locationFaqs.isPublished, 1))
                )
                .orderBy(asc(locationFaqs.orderIndex), asc(locationFaqs.createdAt))
                .limit(12),
        ]
    );

    const translatedStaff = await listStaffInService({
        activeOnly: true,
        lang: normalizeLang(locale) === 'pl' ? undefined : normalizeLang(locale),
    });

    const locationStaffIds = new Set(staffIdResult.map((row) => Number(row.id)));
    const locationStaff = translatedStaff.filter((item) =>
        locationStaffIds.has(Number(item.id))
    ) as StaffProfileRow[];

    return {
        location,
        procedures: proceduresResult,
        staff: locationStaff,
        articles: articlesResult,
        testimonials,
        faqs,
    };
}
