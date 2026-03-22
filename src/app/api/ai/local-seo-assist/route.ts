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

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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
    const contextBlock = buildContextBlock(requestBody);

    return `You are a senior medical SEO copywriter for a premium aesthetics clinic.

Language: ${langName}

Task: improve Local SEO fields for one location page.

Return ONLY valid JSON in this exact shape:
{
  "titleVariant": string,
  "descriptionVariant": string,
    "contentVariant": string,
    "schemaMarkup": object,
    "hreflangOverrides": object
}

Rules:
1. Keep titleVariant concise (max ~65 characters if possible).
2. Keep descriptionVariant concise (max ~160 characters if possible).
3. Keep contentVariant practical, medically responsible, and conversion-focused.
4. Generate schemaMarkup as valid JSON-LD object for this local SEO page (MedicalClinic + relevant context if possible).
5. Include ogImageUrl and ogImageAlt in schemaMarkup. If you can infer image values from context, provide best available values.
6. Generate hreflangOverrides as an object with locale keys like "pl", "en", "de" and URL paths as values.
7. Preserve factual constraints from source data and avoid medical guarantees.
8. Do not include markdown wrappers or explanations outside JSON.

Input JSON:
${contextBlock}`;
}

function insightsPrompt(requestBody: LocalSeoAssistRequest, langName: string): string {
    const contextBlock = buildContextBlock(requestBody);

    return `You are a senior Local SEO analyst for a premium medical platform.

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

        const raw = (await callHuggingFaceWithRetries(apiKey, prompt, {
            maxOutputTokens: mode === 'generate' ? 2200 : 1200,
            temperature: 0.2,
        })) as Record<string, unknown>;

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
