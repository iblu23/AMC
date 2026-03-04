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
    specialization?: string;
    specialties?: string;
    bio?: string;
    seoDescription?: string;
    imageUrl?: string;
    imageAlt?: string;
    email?: string;
    phone?: string;
    seoKeywords?: string;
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
}

export function buildStaffJsonLd(
    staffMember: StaffJsonLdInput,
    siteUrl: string,
    clinicName: string
): Record<string, unknown> {
    const canonical = staffMember.canonicalUrl?.trim() ?? '';
    const url = canonical
        ? canonical.startsWith('http')
            ? canonical
            : `${siteUrl}${canonical.startsWith('/') ? canonical : `/${canonical}`}`
        : `${siteUrl}/zespol/${staffMember.slug}`;
    const desc = staffMember.seoDescription || staffMember.bio || '';

    const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Physician',
        '@id': url,
        name: staffMember.name,
        description: desc,
        url,
    };

    if (staffMember.title) {
        schema.jobTitle = staffMember.title;
    }

    if (staffMember.specialization) {
        schema.medicalSpecialty = staffMember.specialization;
    }

    if (staffMember.specialties) {
        const specialtiesArr = staffMember.specialties
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        if (specialtiesArr.length > 0) {
            schema.knowsAbout = specialtiesArr;
        }
    }

    if (staffMember.imageUrl) {
        schema.image = {
            '@type': 'ImageObject',
            url: staffMember.imageUrl,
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
    const canonical = staffMember.canonicalUrl?.trim() ?? '';
    const url = canonical
        ? canonical.startsWith('http')
            ? canonical
            : `${siteUrl}${canonical.startsWith('/') ? canonical : `/${canonical}`}`
        : `${siteUrl}/zespol/${staffMember.slug}`;

    const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Person',
        '@id': `${url}#person`,
        name: staffMember.name,
        url,
        description: staffMember.seoDescription || staffMember.bio || '',
        worksFor: {
            '@type': 'MedicalClinic',
            '@id': `${siteUrl}/#medical-clinic`,
            name: clinicName,
        },
    };

    if (staffMember.title) {
        schema.jobTitle = staffMember.title;
    }

    if (staffMember.specialization) {
        schema.knowsAbout = [staffMember.specialization];
    }

    if (staffMember.specialties) {
        const specialties = staffMember.specialties
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);

        if (specialties.length > 0) {
            const knowsAbout = Array.isArray(schema.knowsAbout)
                ? [...schema.knowsAbout, ...specialties]
                : specialties;
            schema.knowsAbout = Array.from(new Set(knowsAbout));
        }
    }

    if (staffMember.imageUrl) {
        schema.image = {
            '@type': 'ImageObject',
            url: staffMember.imageUrl,
            ...(staffMember.imageAlt ? { description: staffMember.imageAlt } : {}),
        };
    }

    if (staffMember.email) {
        schema.email = staffMember.email;
    }

    if (staffMember.phone) {
        schema.telephone = staffMember.phone;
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
