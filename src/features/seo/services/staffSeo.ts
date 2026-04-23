/**
 * Staff SEO Utilities
 *
 * Polish-to-ASCII transliteration, slug generation, SEO scoring,
 * JSON-LD structured data (Schema.org Physician), keyword density,
 * readability, and meta tag helpers for the staff management system.
 *
 * Mirrors procedureSeo.ts patterns for consistency.
 */

import { generateSeoSlug, SEO_LIMITS, type SeoLevel, type SeoFieldScore } from './procedureSeo';

export { generateSeoSlug, SEO_LIMITS };
export type { SeoLevel, SeoFieldScore };

// ─── Staff SEO Analysis ─────────────────────────────────────────────────────────

export interface StaffSeoInputData {
    name: string;
    title: string;
    specialization: string;
    seoTitle: string;
    seoDescription: string;
    seoKeywords: string;
    slug: string;
    canonicalUrl: string;
    ogTitle: string;
    ogDescription: string;
    imageAlt: string;
    hasImage: boolean;
    bio: string;
}

export interface StaffSeoAnalysis {
    overall: { score: number; level: SeoLevel };
    title: SeoFieldScore;
    description: SeoFieldScore;
    slug: SeoFieldScore;
    keywords: SeoFieldScore;
    imageAlt: SeoFieldScore;
    ogTags: SeoFieldScore;
    canonical: SeoFieldScore;
    readability: SeoFieldScore;
    keywordDensity: SeoFieldScore;
}

// ─── Field Scorers ──────────────────────────────────────────────────────────────

function scoreTitleLength(seoTitle: string): SeoFieldScore {
    const len = seoTitle.trim().length;
    if (len === 0) return { score: 0, level: 'red', message: 'Brak tytułu SEO' };
    if (len < SEO_LIMITS.title.min)
        return {
            score: 30,
            level: 'red',
            message: `Za krótki tytuł (${len}/${SEO_LIMITS.title.min} min)`,
        };
    if (len > SEO_LIMITS.title.max)
        return {
            score: 50,
            level: 'yellow',
            message: `Za długi tytuł (${len}/${SEO_LIMITS.title.max} max)`,
        };
    if (len >= SEO_LIMITS.title.optimal && len <= SEO_LIMITS.title.max)
        return { score: 100, level: 'green', message: `Optymalny tytuł (${len} znaków)` };
    return { score: 75, level: 'yellow', message: `Akceptowalna długość (${len} znaków)` };
}

function scoreDescriptionLength(desc: string): SeoFieldScore {
    const len = desc.trim().length;
    if (len === 0) return { score: 0, level: 'red', message: 'Brak meta opisu' };
    if (len < SEO_LIMITS.description.min)
        return {
            score: 30,
            level: 'red',
            message: `Za krótki opis (${len}/${SEO_LIMITS.description.min} min)`,
        };
    if (len > SEO_LIMITS.description.max)
        return {
            score: 50,
            level: 'yellow',
            message: `Za długi opis (${len}/${SEO_LIMITS.description.max} max)`,
        };
    if (len >= SEO_LIMITS.description.optimal && len <= SEO_LIMITS.description.max)
        return { score: 100, level: 'green', message: `Optymalny opis (${len} znaków)` };
    return { score: 75, level: 'yellow', message: `Akceptowalna długość (${len} znaków)` };
}

function scoreSlug(slug: string): SeoFieldScore {
    if (!slug) return { score: 0, level: 'red', message: 'Brak slug URL' };
    if (/[^a-z0-9-]/.test(slug))
        return { score: 20, level: 'red', message: 'Slug zawiera niedozwolone znaki' };
    if (slug.length > SEO_LIMITS.slug.max)
        return {
            score: 50,
            level: 'yellow',
            message: `Slug za długi (${slug.length}/${SEO_LIMITS.slug.max})`,
        };
    if (slug.includes('--'))
        return { score: 60, level: 'yellow', message: 'Slug zawiera podwójne myślniki' };
    return { score: 100, level: 'green', message: 'Poprawny slug URL' };
}

function scoreKeywords(keywords: string): SeoFieldScore {
    if (!keywords.trim()) return { score: 0, level: 'red', message: 'Brak słów kluczowych' };
    const kws = keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
    if (kws.length < SEO_LIMITS.keywords.min)
        return {
            score: 40,
            level: 'yellow',
            message: `Za mało słów kluczowych (${kws.length}/${SEO_LIMITS.keywords.min} min)`,
        };
    if (kws.length > SEO_LIMITS.keywords.max)
        return {
            score: 60,
            level: 'yellow',
            message: `Za dużo słów kluczowych (${kws.length}/${SEO_LIMITS.keywords.max} max)`,
        };
    return { score: 100, level: 'green', message: `${kws.length} słów kluczowych` };
}

function scoreImageAlt(imageAlt: string, hasImage: boolean): SeoFieldScore {
    if (!hasImage) return { score: 50, level: 'yellow', message: 'Brak obrazka' };
    if (!imageAlt.trim())
        return { score: 20, level: 'red', message: 'Brak tekstu alternatywnego obrazka' };
    if (imageAlt.length < 10) return { score: 50, level: 'yellow', message: 'Tekst alt za krótki' };
    if (imageAlt.length > 125) return { score: 70, level: 'yellow', message: 'Tekst alt za długi' };
    return { score: 100, level: 'green', message: 'Poprawny tekst alt' };
}

function scoreOgTags(ogTitle: string, ogDescription: string): SeoFieldScore {
    if (!ogTitle && !ogDescription)
        return { score: 0, level: 'red', message: 'Brak tagów Open Graph' };
    if (!ogTitle || !ogDescription)
        return { score: 50, level: 'yellow', message: 'Niekompletne tagi OG' };
    return { score: 100, level: 'green', message: 'Tagi OG kompletne' };
}

function scoreCanonical(canonical: string): SeoFieldScore {
    if (!canonical.trim())
        return {
            score: 30,
            level: 'yellow',
            message: 'Brak canonical URL (zostanie wygenerowany automatycznie)',
        };
    if (!canonical.startsWith('/') && !canonical.startsWith('http'))
        return { score: 40, level: 'red', message: 'Nieprawidłowy format canonical URL' };
    return { score: 100, level: 'green', message: 'Canonical URL ustawiony' };
}

function scoreReadability(text: string): SeoFieldScore {
    if (!text.trim()) return { score: 0, level: 'red', message: 'Brak treści do analizy' };

    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const words = text.split(/\s+/).filter((w) => w.length > 0);

    if (words.length < 20)
        return { score: 40, level: 'yellow', message: 'Za mało tekstu do analizy czytelności' };

    const avgSentenceLength = words.length / Math.max(sentences.length, 1);
    const longWords = words.filter((w) => w.length > 12).length;
    const longWordRatio = longWords / words.length;

    let readabilityScore = 100;
    if (avgSentenceLength > 30) readabilityScore -= 30;
    else if (avgSentenceLength > 20) readabilityScore -= 15;
    if (longWordRatio > 0.3) readabilityScore -= 20;
    else if (longWordRatio > 0.2) readabilityScore -= 10;
    if (sentences.length < 3) readabilityScore -= 15;

    readabilityScore = Math.max(0, readabilityScore);

    const level: SeoLevel =
        readabilityScore >= 70 ? 'green' : readabilityScore >= 40 ? 'yellow' : 'red';
    return { score: readabilityScore, level, message: `Czytelność: ${readabilityScore}/100` };
}

function scoreKeywordDensity(text: string, keywords: string): SeoFieldScore {
    if (!text.trim() || !keywords.trim())
        return { score: 0, level: 'red', message: 'Brak treści lub słów kluczowych' };

    const kws = keywords
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);
    const textLower = text.toLowerCase();
    const words = textLower.split(/\s+/);
    const totalWords = words.length;

    if (totalWords === 0) return { score: 0, level: 'red', message: 'Brak treści' };

    let foundCount = 0;
    for (const kw of kws) {
        const regex = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        const matches = textLower.match(regex);
        if (matches) foundCount += matches.length;
    }

    const density = (foundCount / totalWords) * 100;

    if (density === 0)
        return { score: 10, level: 'red', message: 'Słowa kluczowe nie występują w treści' };
    if (density < 1)
        return {
            score: 50,
            level: 'yellow',
            message: `Niska gęstość słów kluczowych (${density.toFixed(1)}%)`,
        };
    if (density > 4)
        return {
            score: 50,
            level: 'yellow',
            message: `Za wysoka gęstość słów kluczowych (${density.toFixed(1)}%)`,
        };
    return { score: 100, level: 'green', message: `Optymalna gęstość (${density.toFixed(1)}%)` };
}

// ─── Full Staff SEO Analysis ────────────────────────────────────────────────────

export function analyzeStaffSeo(input: StaffSeoInputData): StaffSeoAnalysis {
    const title = scoreTitleLength(input.seoTitle || `${input.name} — ${input.title}`);
    const description = scoreDescriptionLength(input.seoDescription);
    const slug = scoreSlug(input.slug);
    const keywords = scoreKeywords(input.seoKeywords);
    const imageAlt = scoreImageAlt(input.imageAlt, input.hasImage);
    const ogTags = scoreOgTags(input.ogTitle, input.ogDescription);
    const canonical = scoreCanonical(input.canonicalUrl || generateStaffCanonicalUrl(input.slug));
    const fullText = [input.bio, input.seoDescription, input.specialization]
        .filter(Boolean)
        .join(' ');
    const readability = scoreReadability(fullText);
    const keywordDensity = scoreKeywordDensity(fullText, input.seoKeywords);

    const scores = [
        title,
        description,
        slug,
        keywords,
        imageAlt,
        ogTags,
        canonical,
        readability,
        keywordDensity,
    ];
    const avgScore = Math.round(scores.reduce((sum, s) => sum + s.score, 0) / scores.length);
    const overallLevel: SeoLevel = avgScore >= 70 ? 'green' : avgScore >= 40 ? 'yellow' : 'red';

    return {
        overall: { score: avgScore, level: overallLevel },
        title,
        description,
        slug,
        keywords,
        imageAlt,
        ogTags,
        canonical,
        readability,
        keywordDensity,
    };
}

// ─── Canonical URL ──────────────────────────────────────────────────────────────

export function generateStaffCanonicalUrl(slug: string, baseUrl?: string): string {
    const base = baseUrl || '';
    return `${base}/zespol/${slug}`;
}

// ─── Auto-generate Staff SEO Fields ─────────────────────────────────────────────

export function autoGenerateStaffSeoFields(data: {
    name: string;
    title?: string;
    specialization?: string;
    bio?: string;
    slug?: string;
}): {
    seoTitle: string;
    seoDescription: string;
    seoKeywords: string;
    ogTitle: string;
    ogDescription: string;
    canonicalUrl: string;
} {
    const titleParts = [data.name];
    if (data.title) titleParts.push(data.title);
    const seoTitle = `${titleParts.join(' — ')} | Art Medical Center`.substring(0, 60);

    let seoDescription = '';
    if (data.bio) {
        seoDescription = data.bio
            .replace(/\n+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 160);
    } else {
        const parts = [data.name];
        if (data.title) parts.push(data.title);
        if (data.specialization) parts.push(data.specialization);
        seoDescription = `${parts.join(', ')} w Art Medical Center. Umów konsultację.`.substring(
            0,
            160
        );
    }

    const keywordParts = [data.name];
    if (data.specialization) keywordParts.push(data.specialization);
    if (data.title) keywordParts.push(data.title);
    keywordParts.push('lekarz', 'Art Medical Center', 'chirurgia plastyczna');
    const seoKeywords = keywordParts.join(', ');

    const slug = data.slug || generateSeoSlug(data.name);

    return {
        seoTitle,
        seoDescription,
        seoKeywords,
        ogTitle: seoTitle,
        ogDescription: seoDescription,
        canonicalUrl: `/zespol/${slug}`,
    };
}

// ─── JSON-LD Structured Data (Schema.org Physician) ─────────────────────────────

export interface StaffJsonLdInput {
    name: string;
    title?: string;
    slug: string;
    canonicalUrl?: string;
    mainEntityOfPage?: string;
    specialization?: string;
    specialties?: string;
    topSkills?: string;
    bestProcedures?: string;
    achievements?: string;
    groupsClubs?: string;
    bio?: string;
    seoDescription?: string;
    imageUrl?: string;
    imageAlt?: string;
    email?: string;
    phone?: string;
    seoKeywords?: string;
    totalSurgeries?: number;
    happyPatientsPercent?: number;
    seoData?: unknown;
}

export interface StaffPersonSchemaInput {
    name: string;
    slug: string;
    canonicalUrl?: string;
    title?: string;
    specialization?: string;
    specialties?: string;
    bio?: string;
    seoDescription?: string;
    imageUrl?: string;
    imageAlt?: string;
    email?: string;
    phone?: string;
    seoKeywords?: string;
    sameAs?: string[] | string;
}

export function buildStaffJsonLd(
    staffMember: StaffJsonLdInput,
    siteUrl: string,
    clinicName: string
): Record<string, unknown> {
    const parseDelimitedList = (value?: string): string[] =>
        (value || '')
            .split(/[,;\n]+/)
            .map((item) => item.trim())
            .filter(Boolean);

    const normalizeUrl = (value: string): string => {
        if (!value) return value;
        if (value.startsWith('http://') || value.startsWith('https://')) {
            return value;
        }
        return `${siteUrl}${value.startsWith('/') ? value : `/${value}`}`;
    };

    const normalizeObjectArray = (value: unknown): Record<string, unknown>[] => {
        if (!Array.isArray(value)) return [];
        return value.filter(
            (item): item is Record<string, unknown> =>
                typeof item === 'object' && item !== null && !Array.isArray(item)
        );
    };

    const normalizeStringArray = (value: unknown): string[] => {
        if (Array.isArray(value)) {
            return value
                .map((item) => (typeof item === 'string' ? item.trim() : ''))
                .filter(Boolean);
        }

        if (typeof value === 'string') {
            return parseDelimitedList(value);
        }

        return [];
    };

    const toPositiveNumber = (value: unknown): number | undefined => {
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value;
        if (typeof value === 'string') {
            const parsed = Number(value);
            if (Number.isFinite(parsed) && parsed > 0) return parsed;
        }
        return undefined;
    };

    const seoDataObject =
        staffMember.seoData &&
        typeof staffMember.seoData === 'object' &&
        !Array.isArray(staffMember.seoData)
            ? (staffMember.seoData as Record<string, unknown>)
            : undefined;

    const canonical = staffMember.canonicalUrl?.trim() ?? '';
    const url = canonical
        ? canonical.startsWith('http')
            ? canonical
            : `${siteUrl}${canonical.startsWith('/') ? canonical : `/${canonical}`}`
        : `${siteUrl}/zespol/${staffMember.slug}`;
    const desc = staffMember.seoDescription || staffMember.bio || '';

    const mainEntityOfPage =
        typeof staffMember.mainEntityOfPage === 'string' &&
        staffMember.mainEntityOfPage.trim().length > 0
            ? normalizeUrl(staffMember.mainEntityOfPage.trim())
            : url;

    const nameParts = staffMember.name.trim().split(/\s+/).filter(Boolean);
    const knownPrefixes = ['dr', 'dr.', 'lek', 'lek.', 'prof', 'prof.', 'n.', 'med.'];
    const filteredNameParts = [...nameParts];
    while (
        filteredNameParts.length > 1 &&
        knownPrefixes.includes(filteredNameParts[0].toLowerCase())
    ) {
        filteredNameParts.shift();
    }

    const givenName =
        typeof seoDataObject?.givenName === 'string' && seoDataObject.givenName.trim().length > 0
            ? seoDataObject.givenName.trim()
            : filteredNameParts.length > 1
              ? filteredNameParts[0]
              : undefined;

    const familyName =
        typeof seoDataObject?.familyName === 'string' && seoDataObject.familyName.trim().length > 0
            ? seoDataObject.familyName.trim()
            : filteredNameParts.length > 1
              ? filteredNameParts[filteredNameParts.length - 1]
              : undefined;

    const honorificPrefix =
        typeof seoDataObject?.honorificPrefix === 'string' &&
        seoDataObject.honorificPrefix.trim().length > 0
            ? seoDataObject.honorificPrefix.trim()
            : staffMember.title;

    const medicalSpecialty = Array.from(
        new Set([
            ...parseDelimitedList(staffMember.specialization),
            ...parseDelimitedList(staffMember.specialties),
            ...normalizeStringArray(seoDataObject?.medicalSpecialty),
        ])
    );

    const knowsAbout = Array.from(
        new Set([
            ...parseDelimitedList(staffMember.specialties),
            ...parseDelimitedList(staffMember.topSkills),
            ...parseDelimitedList(staffMember.bestProcedures),
            ...normalizeStringArray(seoDataObject?.knowsAbout),
        ])
    );

    const awards = Array.from(
        new Set([
            ...parseDelimitedList(staffMember.achievements),
            ...normalizeStringArray(seoDataObject?.award),
        ])
    );

    const memberships = Array.from(
        new Set([
            ...parseDelimitedList(staffMember.groupsClubs),
            ...normalizeStringArray(seoDataObject?.memberOf),
        ])
    );

    const sameAs = Array.from(new Set(normalizeStringArray(seoDataObject?.sameAs))).map((value) =>
        normalizeUrl(value)
    );

    const alumniFromSeo = normalizeObjectArray(seoDataObject?.alumniOf);
    const alumniFromStrings = normalizeStringArray(seoDataObject?.alumniOf).map((name) => ({
        '@type': 'EducationalOrganization',
        name,
    }));
    const alumniOf = [...alumniFromSeo, ...alumniFromStrings];

    const ratingValue = toPositiveNumber(
        seoDataObject?.ratingValue ?? seoDataObject?.aggregateRatingValue
    );
    const reviewCount = toPositiveNumber(
        seoDataObject?.reviewCount ?? seoDataObject?.aggregateRatingReviewCount
    );
    const bestRating =
        toPositiveNumber(seoDataObject?.bestRating) ??
        (typeof ratingValue === 'number' ? Math.max(5, ratingValue) : 5);
    const worstRating = toPositiveNumber(seoDataObject?.worstRating) ?? 1;

    const imageUrl = staffMember.imageUrl ? normalizeUrl(staffMember.imageUrl) : undefined;
    const imageCaption =
        typeof seoDataObject?.imageCaption === 'string' &&
        seoDataObject.imageCaption.trim().length > 0
            ? seoDataObject.imageCaption.trim()
            : staffMember.imageAlt ||
              `${staffMember.name}${staffMember.title ? ` - ${staffMember.title}` : ''}`;

    const genderValue =
        typeof seoDataObject?.gender === 'string' && seoDataObject.gender.trim().length > 0
            ? seoDataObject.gender.trim()
            : undefined;
    const gender =
        genderValue && genderValue.startsWith('http')
            ? genderValue
            : genderValue
              ? `https://schema.org/${genderValue}`
              : undefined;

    const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Physician',
        '@id': `${url}#person`,
        identifier: `physician-${staffMember.slug}`,
        mainEntityOfPage,
        name: staffMember.name,
        description: desc,
        url,
    };

    if (givenName) {
        schema.givenName = givenName;
    }

    if (familyName) {
        schema.familyName = familyName;
    }

    if (honorificPrefix) {
        schema.honorificPrefix = honorificPrefix;
    }

    if (gender) {
        schema.gender = gender;
    }

    if (staffMember.title) {
        schema.jobTitle = staffMember.title;
    }

    if (medicalSpecialty.length > 0) {
        schema.medicalSpecialty = medicalSpecialty;
    }

    if (knowsAbout.length > 0) {
        schema.knowsAbout = knowsAbout;
    }

    if (imageUrl) {
        schema.image = {
            '@type': 'ImageObject',
            url: imageUrl,
            ...(imageCaption ? { caption: imageCaption } : {}),
            ...(staffMember.imageAlt ? { description: staffMember.imageAlt } : {}),
        };
    }

    schema.worksFor = {
        '@type': 'MedicalClinic',
        '@id': `${siteUrl}/#medical-clinic`,
        name: clinicName,
    };

    if (staffMember.email) {
        schema.email = staffMember.email;
    }

    if (staffMember.phone) {
        schema.telephone = staffMember.phone;
    }

    if (staffMember.email || staffMember.phone) {
        schema.contactPoint = {
            '@type': 'ContactPoint',
            contactType:
                typeof seoDataObject?.contactType === 'string' &&
                seoDataObject.contactType.trim().length > 0
                    ? seoDataObject.contactType.trim()
                    : 'Rejestracja',
            ...(staffMember.phone ? { telephone: staffMember.phone } : {}),
            ...(staffMember.email ? { email: staffMember.email } : {}),
            areaServed:
                typeof seoDataObject?.areaServed === 'string' &&
                seoDataObject.areaServed.trim().length > 0
                    ? seoDataObject.areaServed.trim()
                    : 'PL',
        };
    }

    if (awards.length > 0) {
        schema.award = awards;
    }

    if (memberships.length > 0) {
        schema.memberOf = memberships;
    }

    if (alumniOf.length > 0) {
        schema.alumniOf = alumniOf;
    }

    if (sameAs.length > 0) {
        schema.sameAs = sameAs;
    }

    if (typeof ratingValue === 'number' && typeof reviewCount === 'number') {
        schema.aggregateRating = {
            '@type': 'AggregateRating',
            ratingValue,
            reviewCount,
            bestRating,
            worstRating,
            itemReviewed: {
                '@type': 'Physician',
                '@id': schema['@id'],
                name: schema.name,
            },
        };
    }

    if (
        typeof staffMember.totalSurgeries === 'number' &&
        Number.isFinite(staffMember.totalSurgeries)
    ) {
        schema.interactionStatistic = {
            '@type': 'InteractionCounter',
            interactionType: { '@type': 'https://schema.org/PerformAction' },
            userInteractionCount: staffMember.totalSurgeries,
        };
    }

    if (
        typeof staffMember.happyPatientsPercent === 'number' &&
        Number.isFinite(staffMember.happyPatientsPercent)
    ) {
        schema.additionalProperty = [
            {
                '@type': 'PropertyValue',
                name: 'HappyPatientsPercent',
                value: staffMember.happyPatientsPercent,
            },
        ];
    }

    if (staffMember.seoKeywords) {
        schema.keywords = staffMember.seoKeywords;
    }

    return schema;
}

export function buildStaffPersonSchema(
    staffMember: StaffPersonSchemaInput,
    siteUrl: string,
    clinicName: string
): Record<string, unknown> {
    const parseDelimitedList = (value?: string): string[] =>
        (value || '')
            .split(/[,;\n]+/)
            .map((item) => item.trim())
            .filter(Boolean);

    const normalizeUrl = (value: string): string => {
        if (!value) return value;
        if (value.startsWith('http://') || value.startsWith('https://')) {
            return value;
        }
        return `${siteUrl}${value.startsWith('/') ? value : `/${value}`}`;
    };

    const normalizeStringArray = (value?: string[] | string): string[] => {
        if (Array.isArray(value)) {
            return value.map((item) => item.trim()).filter(Boolean);
        }

        if (typeof value === 'string') {
            return parseDelimitedList(value);
        }

        return [];
    };

    const canonical = staffMember.canonicalUrl?.trim() ?? '';
    const url = canonical
        ? canonical.startsWith('http')
            ? canonical
            : `${siteUrl}${canonical.startsWith('/') ? canonical : `/${canonical}`}`
        : `${siteUrl}/zespol/${staffMember.slug}`;

    const knowsAbout = Array.from(
        new Set([
            ...parseDelimitedList(staffMember.specialization),
            ...parseDelimitedList(staffMember.specialties),
        ])
    );

    const sameAs = Array.from(new Set(normalizeStringArray(staffMember.sameAs))).map((item) =>
        normalizeUrl(item)
    );

    const imageUrl = staffMember.imageUrl ? normalizeUrl(staffMember.imageUrl) : undefined;

    const description = staffMember.seoDescription || staffMember.bio || '';

    const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Person',
        '@id': `${url}#person`,
        name: staffMember.name,
        url,
        mainEntityOfPage: url,
        additionalType: 'https://schema.org/Physician',
        description,
        worksFor: {
            '@type': 'MedicalClinic',
            '@id': `${siteUrl}/#medical-clinic`,
            name: clinicName,
        },
    };

    if (staffMember.title) {
        schema.jobTitle = staffMember.title;
    }

    if (knowsAbout.length > 0) {
        schema.knowsAbout = knowsAbout;
    }

    if (imageUrl) {
        schema.image = {
            '@type': 'ImageObject',
            url: imageUrl,
            ...(staffMember.imageAlt ? { description: staffMember.imageAlt } : {}),
        };
    }

    if (staffMember.email) {
        schema.email = staffMember.email;
    }

    if (staffMember.phone) {
        schema.telephone = staffMember.phone;
    }

    if (staffMember.email || staffMember.phone) {
        schema.contactPoint = {
            '@type': 'ContactPoint',
            contactType: 'Rejestracja',
            ...(staffMember.phone ? { telephone: staffMember.phone } : {}),
            ...(staffMember.email ? { email: staffMember.email } : {}),
            areaServed: 'PL',
        };
    }

    if (sameAs.length > 0) {
        schema.sameAs = sameAs;
    }

    if (staffMember.seoKeywords) {
        schema.keywords = staffMember.seoKeywords;
    }

    return schema;
}

export function extractStaffSchemaMarkup(seoData: unknown): unknown {
    if (!seoData || typeof seoData !== 'object' || Array.isArray(seoData)) {
        return null;
    }

    const candidate = seoData as {
        schemaMarkup?: unknown;
        schema_markup?: unknown;
    };

    return candidate.schemaMarkup ?? candidate.schema_markup ?? null;
}

// ─── Breadcrumb JSON-LD for Staff Hierarchy ─────────────────────────────────────

export function buildStaffBreadcrumbJsonLd(
    staffMember: { name: string; slug: string; specialization?: string },
    siteUrl: string
): Record<string, unknown> {
    const items: { name: string; url: string }[] = [
        { name: 'Strona główna', url: siteUrl },
        { name: 'Zespół', url: `${siteUrl}/zespol` },
    ];

    if (staffMember.specialization) {
        items.push({
            name: staffMember.specialization,
            url: `${siteUrl}/zespol?specialization=${encodeURIComponent(staffMember.specialization)}`,
        });
    }

    items.push({
        name: staffMember.name,
        url: `${siteUrl}/zespol/${staffMember.slug}`,
    });

    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: item.url,
        })),
    };
}
