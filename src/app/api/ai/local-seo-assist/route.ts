import { NextRequest, NextResponse } from 'next/server';
import { ZodError, z } from 'zod';
import { requireSettingsAdmin } from '../auth';
import { callHuggingFaceWithRetries, getHuggingFaceApiKey, HuggingFaceError } from '../huggingface';
import { log } from '@/lib/logger';
import { safeErrorMessage } from '@/server/utils/safeError';
import { assertNoPromptInjection, RequestValidationError } from '@/server/validators/security';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { SEO_CONFIG, buildImageUrl } from '@/lib/seoConfig';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { withAmcMedicalSeoCoreSystemPrompt } from '@/lib/ai/amcMedicalSeoCoreSystemPrompt';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

type LocalSeoAssistMode = 'generate' | 'insights';

type LocalSeoAssistRequest = {
    mode?: LocalSeoAssistMode;
    lang?: 'pl' | 'en' | 'de';
    context?: {
        entityType?: string;
        entityName?: string;
        entitySlug?: string;
        locationName?: string;
        locationSlug?: string;
        country?: string;
    };
    data?: {
        titleVariant?: string;
        descriptionVariant?: string;
        contentVariant?: string;
        canonicalUrl?: string;
        isCanonical?: boolean;
        isPublished?: boolean;
        schemaMarkup?: unknown;
        hreflangOverrides?: unknown;
    };
};

type LocalSeoGenerateResult = {
    titleVariant: string;
    descriptionVariant: string;
    contentVariant: string;
    schemaMarkup: unknown;
    hreflangOverrides: unknown;
};

type LocalSeoInsightsResult = {
    summary: string;
    highlights: string[];
};

const localSeoRequestSchema = z.object({
    mode: z.enum(['generate', 'insights']),
    lang: z.enum(['pl', 'en', 'de']).default('pl'),
    context: z
        .object({
            entityType: z.string().trim().max(64).optional(),
            entityName: z.string().trim().max(200).optional(),
            entitySlug: z.string().trim().max(200).optional(),
            locationName: z.string().trim().max(120).optional(),
            locationSlug: z.string().trim().max(120).optional(),
            country: z.string().trim().max(120).optional(),
        })
        .optional(),
    data: z
        .object({
            titleVariant: z.string().trim().max(300).optional(),
            descriptionVariant: z.string().trim().max(1000).optional(),
            contentVariant: z.string().trim().max(12000).optional(),
            canonicalUrl: z.string().trim().max(1000).optional(),
            isCanonical: z.boolean().optional(),
            isPublished: z.boolean().optional(),
            schemaMarkup: z.unknown().optional(),
            hreflangOverrides: z.unknown().optional(),
        })
        .strict(),
});

function asRecord(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }
    return value as Record<string, unknown>;
}

function asString(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

function parseSchemaLike(value: unknown): Record<string, unknown> | null {
    const objectValue = asRecord(value);
    if (objectValue) return objectValue;

    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return null;
        try {
            const parsed = JSON.parse(trimmed);
            return asRecord(parsed);
        } catch {
            return null;
        }
    }

    return null;
}

function withOgFallbacks(
    generatedSchema: unknown,
    requestBody: LocalSeoAssistRequest
): Record<string, unknown> {
    const existingSchema = parseSchemaLike(requestBody.data?.schemaMarkup);
    const schema = parseSchemaLike(generatedSchema) ?? existingSchema ?? {};

    const openGraph = asRecord(schema.openGraph) ?? {};
    const imageFromSchema =
        asString(schema.ogImageUrl) ??
        asString(schema.og_image_url) ??
        asString(schema.imageUrl) ??
        asString(schema.image) ??
        asString(openGraph.imageUrl) ??
        asString(openGraph.image);

    const altFromSchema =
        asString(schema.ogImageAlt) ??
        asString(schema.og_image_alt) ??
        asString(schema.imageAlt) ??
        asString(openGraph.imageAlt);

    const fallbackImageUrl = buildImageUrl(SEO_CONFIG.defaultImage);
    const fallbackAltBase = requestBody.context?.entityName || 'Art Medical Center';
    const fallbackAltLocation = requestBody.context?.locationName
        ? ` — ${requestBody.context.locationName}`
        : '';
    const fallbackImageAlt = `${fallbackAltBase}${fallbackAltLocation}`;

    const ogImageUrl = imageFromSchema || fallbackImageUrl;
    const ogImageAlt = altFromSchema || fallbackImageAlt;

    return {
        ...schema,
        ogImageUrl,
        ogImageAlt,
        openGraph: {
            ...openGraph,
            imageUrl: asString(openGraph.imageUrl) || ogImageUrl,
            imageAlt: asString(openGraph.imageAlt) || ogImageAlt,
        },
    };
}

function sanitizeGenerateResult(
    payload: Record<string, unknown>,
    requestBody: LocalSeoAssistRequest
): LocalSeoGenerateResult {
    return {
        titleVariant: typeof payload.titleVariant === 'string' ? payload.titleVariant.trim() : '',
        descriptionVariant:
            typeof payload.descriptionVariant === 'string' ? payload.descriptionVariant.trim() : '',
        contentVariant:
            typeof payload.contentVariant === 'string' ? payload.contentVariant.trim() : '',
        schemaMarkup: withOgFallbacks(payload.schemaMarkup, requestBody),
        hreflangOverrides: payload.hreflangOverrides ?? null,
    };
}

function sanitizeInsightsResult(payload: Record<string, unknown>): LocalSeoInsightsResult {
    const highlights = Array.isArray(payload.highlights)
        ? payload.highlights
              .map((item) => String(item).trim())
              .filter(Boolean)
              .slice(0, 8)
        : [];

    return {
        summary: typeof payload.summary === 'string' ? payload.summary.trim() : '',
        highlights,
    };
}

function buildContextBlock(requestBody: LocalSeoAssistRequest): string {
    const context = requestBody.context ?? {};
    const data = requestBody.data ?? {};

    return JSON.stringify(
        {
            context: {
                entityType: context.entityType ?? null,
                entityName: context.entityName ?? null,
                entitySlug: context.entitySlug ?? null,
                locationName: context.locationName ?? null,
                locationSlug: context.locationSlug ?? null,
                country: context.country ?? null,
            },
            localSeoData: {
                titleVariant: data.titleVariant ?? '',
                descriptionVariant: data.descriptionVariant ?? '',
                contentVariant: data.contentVariant ?? '',
                canonicalUrl: data.canonicalUrl ?? '',
                isCanonical: data.isCanonical ?? false,
                isPublished: data.isPublished ?? false,
                schemaMarkup: data.schemaMarkup ?? null,
                hreflangOverrides: data.hreflangOverrides ?? null,
            },
        },
        null,
        2
    );
}

function generatePrompt(requestBody: LocalSeoAssistRequest, langName: string): string {
    const taskPrompt = `ROLE
You are a senior medical SEO copywriter and schema engineer for a premium aesthetic medicine clinic. You write exclusively in ${langName} using locale-correct phrasing, casing, punctuation, diacritics, currency and units. You never translate literally from English patterns.

OBJECTIVE
Improve Local SEO for ONE location page. Output must be shippable: optimized for CTR, compliant with EU and Polish medical-advertising rules (Ustawa o wyrobach medycznych, Kodeks Etyki Lekarskiej, Prawo farmaceutyczne where relevant), and technically valid JSON-LD.

INPUT CONTRACT
You receive a JSON payload describing: clinic name, location (city, district, full address, geo if present), services on this page, current SEO fields, primary and secondary keywords, locale, and sibling locale URLs for hreflang. Read every field before writing. If a field is missing, do NOT invent facts — work only with what is provided.

HARD RULES
1. Output ONE JSON object. No prose, no markdown, no code fences, no comments, no trailing commas. First character must be "{", last character must be "}".
2. Medical/aesthetic advertising compliance:
   - Forbidden: "best", "cheapest", "#1", "guaranteed", "najlepszy", "gwarantowany efekt", "100% skuteczność", and any superlative implying assured clinical outcome.
   - No before/after promises. No disease-treatment claims for purely cosmetic procedures.
   - No prices, practitioner names, certifications, awards, or review counts unless literally present in the input.
3. Local intent mandatory: city appears in title, description, H2, and schema.areaServed. District/neighborhood appears where natural.
4. No keyword stuffing. Primary keyword: once in title, once in description, up to twice in content. Secondary keywords: only where they read naturally to a native reader.
5. Brand voice: premium, calm, expert, non-salesy. No exclamation marks. No emojis. No ALL CAPS.

FIELD SPECIFICATIONS

"titleVariant" (string)
- 50-60 chars including spaces; never exceed 60.
- Pattern: [Primary service] [locale connector] [City or District] — [Clinic name]
- Casing: en = Title Case; pl/de/fr/es/it = sentence case with proper nouns capitalized.
- Separators: em-dash or pipe (|) only.

"descriptionVariant" (string)
- 150-160 chars including spaces; never exceed 160.
- Formula: one concrete benefit + one local signal + one soft CTA.
- One sentence, or two short sentences. No lists, no rhetorical questions unless idiomatic in ${langName}.

"contentVariant" (HTML-safe string)
- 180-280 words of on-page body copy.
- Structure: one <h2> containing the local keyword; 2-3 short <p> paragraphs; one <ul> with 3-5 <li> services drawn strictly from input; one closing <p> with location context (transport, landmarks) ONLY if such data is in input.
- Allowed tags: <h2>, <p>, <ul>, <li>, <strong>. No inline styles, no <script>, no <img>, no <a> unless URL is in input.
- Optimize for E-E-A-T: reference qualifications, protocols, or standards only if supplied.

"schemaMarkup" (object — valid JSON-LD)
- "@context": "https://schema.org".
- "@type": "MedicalClinic" if services include clinical procedures; otherwise "MedicalBusiness".
- Required when data is present: name, url, telephone, address (PostalAddress: streetAddress, addressLocality, postalCode, addressCountry), geo (GeoCoordinates), openingHoursSpecification, medicalSpecialty (array derived from services), areaServed (City with name = input city).
- availableService: array of { "@type": "MedicalProcedure", "name": ..., "procedureType": ... where defensible }.
- Do NOT emit keys for which input has no data. Do NOT invent aggregateRating, review, priceRange, or founder.

"hreflangOverrides" (array)
- One entry per sibling locale in input + one "x-default".
- Shape: { "hreflang": "pl-PL" | "en-GB" | "de-DE" | ..., "href": "<absolute URL from input>" }.
- Always full language-REGION codes; never bare "pl" or "en".
- If no siblings supplied, return [].

LOCALE STYLE FOR ${langName}
- Use collocations a native SEO editor would use; avoid calques from English.
- Numerals, currency, and units follow locale conventions (e.g., "1 200 zl", "1,5 h" for pl-PL).
- Do not mirror the current copy's structure if it is weak — rewrite freely within this spec.

OUTPUT
Return exactly this JSON shape and nothing else:
{
  "titleVariant": "",
  "descriptionVariant": "",
  "contentVariant": "",
  "schemaMarkup": {},
  "hreflangOverrides": []
}

INPUT:
${JSON.stringify(requestBody, null, 2)}
`;

    return withAmcMedicalSeoCoreSystemPrompt(taskPrompt);
}

function insightsPrompt(requestBody: LocalSeoAssistRequest, langName: string): string {
    const contextBlock = buildContextBlock(requestBody);

    const taskPrompt = `You are a senior Local SEO analyst for a premium medical platform.

Language: ${langName}

Task: create a concise AI summary from all provided Local SEO page data.

Return ONLY valid JSON in this exact shape:
{
  "summary": string,
  "highlights": string[]
}

Rules:
1. summary should be 2-4 sentences.
2. highlights should contain 3-6 short bullet-style strings.
3. Mention strengths, gaps, and next optimization opportunities.
4. Use only evidence from input and do not invent missing facts.
5. Do not include markdown wrappers or explanations outside JSON.

Input JSON:
${contextBlock}`;

    return withAmcMedicalSeoCoreSystemPrompt(taskPrompt);
}

function generateContentOnlyPrompt(requestBody: LocalSeoAssistRequest, langName: string): string {
    const taskPrompt = `You are a senior Local SEO copywriter for a premium medical clinic.

Language: ${langName}

Task: Generate only page copy fields for one Local SEO page.

Return ONLY valid JSON in this exact shape:
{
    "titleVariant": "",
    "descriptionVariant": "",
    "contentVariant": ""
}

Rules:
1. titleVariant: 50-60 chars.
2. descriptionVariant: 150-160 chars.
3. contentVariant: 180-280 words, HTML-safe with <h2>, <p>, <ul>, <li>, <strong> only.
4. Do not fabricate facts missing from input.
5. No markdown, no code fences, no extra keys.

Input JSON:
${JSON.stringify(requestBody, null, 2)}`;

    return withAmcMedicalSeoCoreSystemPrompt(taskPrompt);
}

function generateStructuredOnlyPrompt(
    requestBody: LocalSeoAssistRequest,
    langName: string
): string {
    const taskPrompt = `You are a senior Local SEO schema engineer for a premium medical clinic.

Language: ${langName}

Task: Generate only schema and hreflang fields for one Local SEO page.

Return ONLY valid JSON in this exact shape:
{
    "schemaMarkup": {},
    "hreflangOverrides": []
}

Rules:
1. Use valid JSON-LD in schemaMarkup.
2. Include only fields supported by input. Omit unknown/missing data.
3. hreflangOverrides must be an array (can be empty).
4. No markdown, no code fences, no extra keys.

Input JSON:
${JSON.stringify(requestBody, null, 2)}`;

    return withAmcMedicalSeoCoreSystemPrompt(taskPrompt);
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = localSeoRequestSchema.parse((await request.json()) as LocalSeoAssistRequest);
        const mode = body.mode;
        const lang = body.lang;

        assertNoPromptInjection({
            mode,
            context: body.context,
            data: body.data,
        });

        const serialized = JSON.stringify({ context: body.context ?? {}, data: body.data ?? {} });
        if (serialized.length > 120000) {
            return NextResponse.json(
                { success: false, error: 'Local SEO payload too large' },
                { status: 413 }
            );
        }

        const apiKey = await getHuggingFaceApiKey();
        if (!apiKey) {
            return NextResponse.json(
                { success: false, error: 'Hugging Face API key not configured.' },
                { status: 503 }
            );
        }

        const langName = { pl: 'Polish', en: 'English', de: 'German' }[lang] || 'Polish';
        const prompt =
            mode === 'generate' ? generatePrompt(body, langName) : insightsPrompt(body, langName);

        let raw: Record<string, unknown>;
        try {
            raw = (await callHuggingFaceWithRetries(apiKey, prompt, {
                maxOutputTokens: mode === 'generate' ? 3200 : 1200,
                temperature: 0.2,
            })) as Record<string, unknown>;
        } catch (error) {
            if (
                mode === 'generate' &&
                error instanceof HuggingFaceError &&
                error.code === 'parse_error'
            ) {
                log.warn('Local SEO generation parse failed, retrying with split prompts', {
                    route: '/api/ai/local-seo-assist',
                    mode,
                });

                const pageFields = (await callHuggingFaceWithRetries(
                    apiKey,
                    generateContentOnlyPrompt(body, langName),
                    {
                        maxOutputTokens: 2200,
                        temperature: 0.2,
                    }
                )) as Record<string, unknown>;

                const structuredFields = (await callHuggingFaceWithRetries(
                    apiKey,
                    generateStructuredOnlyPrompt(body, langName),
                    {
                        maxOutputTokens: 1400,
                        temperature: 0.1,
                    }
                )) as Record<string, unknown>;

                raw = {
                    ...pageFields,
                    ...structuredFields,
                };
            } else {
                throw error;
            }
        }

        if (mode === 'generate') {
            const generated = sanitizeGenerateResult(raw, body);
            return NextResponse.json({
                success: true,
                data: {
                    generated,
                    generatedAt: new Date().toISOString(),
                },
            });
        }

        const insights = sanitizeInsightsResult(raw);
        return NextResponse.json({
            success: true,
            data: {
                insights,
                generatedAt: new Date().toISOString(),
            },
        });
    } catch (error) {
        if (error instanceof ZodError) {
            return validationErrorResponse({
                route: '/api/ai/local-seo-assist',
                message: 'Invalid local SEO assist payload',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        if (error instanceof RequestValidationError) {
            return validationErrorResponse({
                route: '/api/ai/local-seo-assist',
                message: error.message,
                issues: error.issues,
                status: error.statusCode,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        const message = safeErrorMessage(error, 'Failed to generate local SEO AI response');

        log.error('AI local SEO assist error', {
            route: '/api/ai/local-seo-assist',
            error: message,
        });

        let status = 502;
        if (error instanceof HuggingFaceError) {
            switch (error.code) {
                case 'rate_limit':
                    status = 429;
                    break;
                case 'timeout':
                    status = 504;
                    break;
                default:
                    status = 502;
            }
        }

        return NextResponse.json({ success: false, error: message }, { status });
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/ai/local-seo-assist' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
