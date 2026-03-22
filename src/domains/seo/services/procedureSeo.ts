/**
 * Procedure SEO Utilities
 *
 * Polish-to-ASCII transliteration, slug generation, SEO scoring,
 * keyword density analysis, readability scoring, and meta tag helpers
 * for the medical procedures management system.
 */

// ─── Polish Transliteration Map ─────────────────────────────────────────────────

const POLISH_CHAR_MAP: Record<string, string> = {
    ą: 'a',
    ć: 'c',
    ę: 'e',
    ł: 'l',
    ń: 'n',
    ó: 'o',
    ś: 's',
    ź: 'z',
    ż: 'z',
    Ą: 'A',
    Ć: 'C',
    Ę: 'E',
    Ł: 'L',
    Ń: 'N',
    Ó: 'O',
    Ś: 'S',
    Ź: 'Z',
    Ż: 'Z',
};

const EXTENDED_CHAR_MAP: Record<string, string> = {
    ...POLISH_CHAR_MAP,
    à: 'a',
    á: 'a',
    â: 'a',
    ã: 'a',
    ä: 'a',
    å: 'a',
    è: 'e',
    é: 'e',
    ê: 'e',
    ë: 'e',
    ì: 'i',
    í: 'i',
    î: 'i',
    ï: 'i',
    ò: 'o',
    ô: 'o',
    õ: 'o',
    ö: 'o',
    ù: 'u',
    ú: 'u',
    û: 'u',
    ü: 'u',
    ç: 'c',
    ñ: 'n',
    š: 's',
    ž: 'z',
    ľ: 'l',
    ß: 'ss',
    æ: 'ae',
    œ: 'oe',
};

// ─── Slug Generation ────────────────────────────────────────────────────────────

/**
 * Generate an SEO-friendly ASCII slug from Polish (or mixed) text.
 * Handles Polish diacritics, medical terminology, and common edge cases.
 */
export function generateSeoSlug(name: string): string {
    if (!name || !name.trim()) return '';

    let slug = name.toLowerCase().trim();

    // Replace known characters
    slug = slug
        .split('')
        .map((ch) => EXTENDED_CHAR_MAP[ch] ?? ch)
        .join('');

    // Replace non-alphanumeric with hyphens
    slug = slug
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);

    return slug;
}

/**
 * Generate a canonical URL for a procedure.
 */
export function generateCanonicalUrl(slug: string, baseUrl?: string): string {
    const base = baseUrl || '';
    return `${base}/zabiegi/${slug}`;
}

// ─── SEO Score Thresholds ───────────────────────────────────────────────────────

export const SEO_LIMITS = {
    title: { min: 30, optimal: 50, max: 60 },
    description: { min: 120, optimal: 150, max: 160 },
    slug: { max: 75 },
    keywords: { min: 3, max: 10 },
} as const;

export type SeoLevel = 'red' | 'yellow' | 'green';

export interface SeoFieldScore {
    score: number;
    level: SeoLevel;
    message: string;
}

export interface SeoAnalysis {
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

function scoreTitleLength(title: string): SeoFieldScore {
    const len = title.trim().length;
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

// ─── Readability Score ──────────────────────────────────────────────────────────

/**
 * Simple readability scoring based on sentence length and word complexity.
 * Optimized for Polish medical text — not a full Flesch-Kincaid equivalent,
 * but sufficient for real-time admin feedback.
 */
function scoreReadability(text: string): SeoFieldScore {
    if (!text.trim()) return { score: 0, level: 'red', message: 'Brak treści do analizy' };

    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const words = text.split(/\s+/).filter((w) => w.length > 0);

    if (words.length < 20)
        return { score: 40, level: 'yellow', message: 'Za mało tekstu do analizy czytelności' };

    const avgSentenceLength = words.length / Math.max(sentences.length, 1);
    const longWords = words.filter((w) => w.length > 12).length;
    const longWordRatio = longWords / words.length;

    // Penalize very long sentences and high ratio of long words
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

// ─── Keyword Density ────────────────────────────────────────────────────────────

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

// ─── Full SEO Analysis ──────────────────────────────────────────────────────────

export interface SeoInputData {
    name: string;
    seoTitle: string;
    seoDescription: string;
    seoKeywords: string;
    slug: string;
    canonicalUrl: string;
    ogTitle: string;
    ogDescription: string;
    imageAlt: string;
    hasImage: boolean;
    description: string;
}

export function analyzeSeo(input: SeoInputData): SeoAnalysis {
    const title = scoreTitleLength(input.seoTitle || input.name);
    const description = scoreDescriptionLength(input.seoDescription);
    const slug = scoreSlug(input.slug);
    const keywords = scoreKeywords(input.seoKeywords);
    const imageAlt = scoreImageAlt(input.imageAlt, input.hasImage);
    const ogTags = scoreOgTags(input.ogTitle, input.ogDescription);
    const canonical = scoreCanonical(input.canonicalUrl || generateCanonicalUrl(input.slug));
    const fullText = [input.description, input.seoDescription].filter(Boolean).join(' ');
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

// ─── JSON-LD Structured Data for DB Procedures ─────────────────────────────────

export interface ProcedureJsonLdInput {
    name: string;
    slug: string;
    description?: string;
    seoDescription?: string;
    category?: string;
    subcategory?: string;
    imageUrl?: string;
    imageAlt?: string;
    price?: number;
    priceText?: string;
    durationMinutes?: number;
    requirements?: string;
    contraindications?: string;
    seoKeywords?: string;
}

export function buildProcedureJsonLd(
    procedure: ProcedureJsonLdInput,
    siteUrl: string,
    clinicName: string
): Record<string, unknown> {
    const url = `${siteUrl}/zabiegi/${procedure.slug}`;
    const desc = procedure.seoDescription || procedure.description || '';

    const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'MedicalProcedure',
        '@id': url,
        identifier: `medical-procedure-${procedure.slug}`,
        name: procedure.name,
        description: desc,
        url,
        procedureType: 'https://schema.org/SurgicalProcedure',
        status: 'https://schema.org/ActiveActionStatus',
        howPerformed: {
            '@type': 'MedicalClinic',
            '@id': `${siteUrl}/#medical-clinic`,
            name: clinicName,
        },
    };

    if (procedure.imageUrl) {
        schema.image = {
            '@type': 'ImageObject',
            url: procedure.imageUrl,
            ...(procedure.imageAlt ? { description: procedure.imageAlt } : {}),
        };
    }

    if (procedure.price && procedure.price > 0) {
        schema.offers = {
            '@type': 'Offer',
            price: procedure.price,
            priceCurrency: 'PLN',
            availability: 'https://schema.org/InStock',
        };
    }

    if (procedure.durationMinutes) {
        const hours = Math.floor(procedure.durationMinutes / 60);
        const mins = procedure.durationMinutes % 60;
        schema.procedureDuration = `PT${hours > 0 ? `${hours}H` : ''}${mins}M`;
    }

    if (procedure.requirements) {
        schema.preparation = procedure.requirements;
    }

    if (procedure.contraindications) {
        schema.contraindication = procedure.contraindications;
    }

    if (procedure.category) {
        schema.bodyLocation = procedure.subcategory || procedure.category;
    }

    if (procedure.seoKeywords) {
        schema.keywords = procedure.seoKeywords;
    }

    return schema;
}

// ─── Breadcrumb JSON-LD for Procedure Hierarchy ─────────────────────────────────

export function buildProcedureBreadcrumbJsonLd(
    procedure: { name: string; slug: string; category?: string; subcategory?: string },
    siteUrl: string
): Record<string, unknown> {
    const items: { name: string; url: string }[] = [
        { name: 'Strona główna', url: siteUrl },
        { name: 'Zabiegi', url: `${siteUrl}/zabiegi` },
    ];

    if (procedure.category) {
        items.push({
            name: procedure.category,
            url: `${siteUrl}/zabiegi?category=${encodeURIComponent(procedure.category)}`,
        });
    }
    if (procedure.subcategory) {
        items.push({
            name: procedure.subcategory,
            url: `${siteUrl}/zabiegi?subcategory=${encodeURIComponent(procedure.subcategory)}`,
        });
    }
    items.push({ name: procedure.name, url: `${siteUrl}/zabiegi/${procedure.slug}` });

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

// ─── Auto-generate SEO fields from procedure data ──────────────────────────────

export function autoGenerateSeoFields(data: {
    name: string;
    description?: string;
    category?: string;
    slug?: string;
}): {
    seoTitle: string;
    seoDescription: string;
    seoKeywords: string;
    ogTitle: string;
    ogDescription: string;
    canonicalUrl: string;
} {
    const seoTitle = `${data.name} | Art Medical Center`.substring(0, 60);

    let seoDescription = '';
    if (data.description) {
        seoDescription = data.description
            .replace(/\n+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 160);
    } else {
        seoDescription =
            `${data.name} — profesjonalny zabieg w Art Medical Center. Sprawdź szczegóły, cenę i umów konsultację.`.substring(
                0,
                160
            );
    }

    const keywordParts = [data.name];
    if (data.category) keywordParts.push(data.category);
    keywordParts.push('zabieg', 'Art Medical Center', 'chirurgia plastyczna');
    const seoKeywords = keywordParts.join(', ');

    const slug = data.slug || generateSeoSlug(data.name);

    return {
        seoTitle,
        seoDescription,
        seoKeywords,
        ogTitle: seoTitle,
        ogDescription: seoDescription,
        canonicalUrl: `/zabiegi/${slug}`,
    };
}
