import { NextRequest, NextResponse } from 'next/server';
import { z, ZodError } from 'zod';
import { requireSettingsAdmin } from '../auth';
import { callHuggingFaceWithRetries, getHuggingFaceApiKey, HuggingFaceError } from '../huggingface';
import { log } from '@/lib/logger';
import { safeErrorMessage } from '@/server/utils/safeError';
import { assertNoPromptInjection, RequestValidationError } from '@/server/validators/security';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const requestSchema = z.object({
    cityName: z.string().trim().min(1).max(120),
    countryName: z.string().trim().min(1).max(120),
    countryCode: z.string().trim().length(2),
    lang: z.enum(['pl', 'en', 'de']).default('en'),
});

export type LocationGeoAssistResult = {
    region: string;
    regionCode: string;
    postalCode: string;
    latitude: number | null;
    longitude: number | null;
    population: number | null;
    distanceFromClinicKm: number | null;
    metaTitle: string;
    metaDescription: string;
    seoKeywords: string;
    parkingInfo: string;
    publicTransportInfo: string;
    accommodationInfo: string;
    nearbyLandmarks: string[];
};

function buildPrompt(cityName: string, countryName: string, countryCode: string, langName: string): string {
    return `You are a senior medical tourism SEO specialist for Art Medical Center, a premium plastic surgery clinic in Szczecin, Poland.

TASK
Fill in geographic and SEO data for a location page targeting patients from "${cityName}", ${countryName} (${countryCode}).

CLINIC CONTEXT
- Clinic: Art Medical Center (AMC) — Szczecin, Poland
- Specialty: Plastic, reconstructive and aesthetic surgery
- Languages: Polish, German, English
- Nearby airports: Szczecin-Goleniów (SZZ), Berlin Brandenburg (BER)

OUTPUT LANGUAGE: ${langName}

RULES
1. Return ONLY valid JSON. No markdown, no code fences, no comments. First char "{", last char "}".
2. Use real geographic data for the city. Do NOT invent coordinates or population — use well-known approximate values.
3. distanceFromClinicKm: straight-line approximate distance from the city centre to Szczecin (Poland). Use known geography.
4. metaTitle: 50-60 chars, city-focused, medical travel intent. No guarantees, no superlatives.
5. metaDescription: 150-160 chars, benefit + local signal + soft CTA. EU medical advertising safe.
6. seoKeywords: 5-8 comma-separated phrases relevant to medical travel from that city to Szczecin.
7. publicTransportInfo: how patients realistically travel from this city to the clinic (train, flight, bus, car). Be factual. 1-3 sentences.
8. parkingInfo: parking context near the clinic in Szczecin, or travel logistics. 1-2 sentences.
9. accommodationInfo: typical accommodation options patients use when visiting Szczecin for surgery. 1-2 sentences.
10. nearbyLandmarks: 3-5 well-known landmarks in the patient's CITY (not Szczecin) — as travel context references.
11. If data is genuinely unknown, return null for numbers and "" for strings.

RETURN SHAPE (exactly):
{
  "region": "string — primary administrative region/state of the city",
  "regionCode": "string — ISO 3166-2 subdivision code e.g. DE-BE",
  "postalCode": "string — a representative central postcode for the city",
  "latitude": number | null,
  "longitude": number | null,
  "population": number | null,
  "distanceFromClinicKm": number | null,
  "metaTitle": "string",
  "metaDescription": "string",
  "seoKeywords": "string",
  "publicTransportInfo": "string",
  "parkingInfo": "string",
  "accommodationInfo": "string",
  "nearbyLandmarks": ["string", ...]
}

CITY: ${cityName}, ${countryName}`;
}

function sanitizeResult(raw: Record<string, unknown>): LocationGeoAssistResult {
    const toStr = (v: unknown): string =>
        typeof v === 'string' ? v.trim() : '';
    const toNum = (v: unknown): number | null =>
        typeof v === 'number' && isFinite(v) ? v : null;
    const toStrArr = (v: unknown): string[] =>
        Array.isArray(v)
            ? v.map((item) => String(item).trim()).filter(Boolean).slice(0, 8)
            : [];

    return {
        region: toStr(raw.region),
        regionCode: toStr(raw.regionCode),
        postalCode: toStr(raw.postalCode),
        latitude: toNum(raw.latitude),
        longitude: toNum(raw.longitude),
        population: toNum(raw.population),
        distanceFromClinicKm: toNum(raw.distanceFromClinicKm),
        metaTitle: toStr(raw.metaTitle),
        metaDescription: toStr(raw.metaDescription),
        seoKeywords: toStr(raw.seoKeywords),
        parkingInfo: toStr(raw.parkingInfo),
        publicTransportInfo: toStr(raw.publicTransportInfo),
        accommodationInfo: toStr(raw.accommodationInfo),
        nearbyLandmarks: toStrArr(raw.nearbyLandmarks),
    };
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = requestSchema.parse(await request.json());

        assertNoPromptInjection({ cityName: body.cityName, countryName: body.countryName });

        const apiKey = await getHuggingFaceApiKey();
        if (!apiKey) {
            return NextResponse.json(
                { success: false, error: 'Hugging Face API key not configured.' },
                { status: 503 }
            );
        }

        const langName = { pl: 'Polish', en: 'English', de: 'German' }[body.lang];
        const prompt = buildPrompt(body.cityName, body.countryName, body.countryCode, langName);

        const raw = (await callHuggingFaceWithRetries(apiKey, prompt, {
            maxOutputTokens: 1200,
            temperature: 0.1,
        })) as Record<string, unknown>;

        const result = sanitizeResult(raw);

        log.info('Location geo assist generated', {
            route: '/api/ai/location-geo-assist',
            metadata: { city: body.cityName, country: body.countryName },
        });

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof ZodError) {
            return validationErrorResponse({
                route: '/api/ai/location-geo-assist',
                message: 'Invalid location geo assist payload',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        if (error instanceof RequestValidationError) {
            return validationErrorResponse({
                route: '/api/ai/location-geo-assist',
                message: error.message,
                issues: error.issues,
                status: error.statusCode,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        const message = safeErrorMessage(error, 'Failed to generate location geo data');
        log.error('Location geo assist error', {
            route: '/api/ai/location-geo-assist',
            error: message,
        });

        let status = 502;
        if (error instanceof HuggingFaceError) {
            status = error.code === 'rate_limit' ? 429 : error.code === 'timeout' ? 504 : 502;
        }

        return NextResponse.json({ success: false, error: message }, { status });
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/ai/location-geo-assist' });
export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
