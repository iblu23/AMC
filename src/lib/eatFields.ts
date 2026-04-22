/**
 * E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness) types
 * and schema.org helpers shared between procedures and patient content pages.
 *
 * DB columns involved:
 *   - medically_reviewed_by  → FK → staff.id
 *   - medically_reviewed_at  → timestamp
 *   - last_updated_at        → timestamp (editorial, distinct from system updated_at)
 *   - citations              → json (CitationEntry[])
 */

export interface CitationEntry {
    title: string;
    url?: string;
    authors?: string;
    year?: number;
    journal?: string;
    pmid?: string;
}

export interface EatReviewer {
    id: number;
    name: string;
    title: string;
    slug: string | null;
}

export interface EatFields {
    reviewedBy: EatReviewer | null;
    /** ISO timestamp of last medical review. */
    reviewedAt: string | null;
    /** ISO timestamp of last editorial content update (not the system updated_at). */
    lastUpdatedAt: string | null;
    citations: CitationEntry[];
}

export function parseEatCitations(raw: unknown): CitationEntry[] {
    if (!Array.isArray(raw)) return [];
    return raw.filter(
        (item): item is CitationEntry =>
            item != null &&
            typeof item === 'object' &&
            typeof (item as Record<string, unknown>).title === 'string'
    );
}

function isoDateOnly(isoStr: string): string {
    return isoStr.slice(0, 10);
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.pl';

/**
 * Build a `MedicalWebPage` JSON-LD block for SSR injection.
 * Emitted in addition to any existing `MedicalProcedure` or other schema.
 * Fields are omitted when empty so the output is minimal when data is sparse.
 */
export function buildEatMedicalWebPageJsonLd(opts: {
    name: string;
    url: string;
    description?: string;
    eat: EatFields;
}): Record<string, unknown> {
    const { name, url, description, eat } = opts;

    const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'MedicalWebPage',
        name,
        url,
    };

    if (description) schema.description = description;

    if (eat.lastUpdatedAt) schema.dateModified = isoDateOnly(eat.lastUpdatedAt);
    if (eat.reviewedAt) schema.lastReviewed = isoDateOnly(eat.reviewedAt);

    if (eat.reviewedBy) {
        const reviewer: Record<string, unknown> = {
            '@type': 'Physician',
            name: eat.reviewedBy.name,
        };
        if (eat.reviewedBy.title) reviewer.jobTitle = eat.reviewedBy.title;
        if (eat.reviewedBy.slug) {
            reviewer['@id'] = `${SITE_URL}/pl/zespol/${eat.reviewedBy.slug}`;
        }
        schema.reviewedBy = reviewer;
    }

    if (eat.citations.length > 0) {
        schema.citation = eat.citations.map((c) => {
            const entry: Record<string, unknown> = {
                '@type': 'CreativeWork',
                name: c.title,
            };
            if (c.url) entry.url = c.url;
            if (c.authors) entry.author = c.authors;
            if (c.year) entry.datePublished = String(c.year);
            if (c.journal) entry.publisher = { '@type': 'Organization', name: c.journal };
            if (c.pmid) entry.identifier = `pmid:${c.pmid}`;
            return entry;
        });
    }

    return schema;
}
