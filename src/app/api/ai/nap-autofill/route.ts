/**
 * AI NAP Autofill
 *
 * Reads current clinic NAP from DB (falling back to SEO_CONFIG),
 * passes it through HuggingFace to normalise / enrich missing fields,
 * and returns a structured payload matching the ClinicNapManager form.
 *
 * @path POST /api/ai/nap-autofill
 */
import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { callHuggingFaceWithRetries, getHuggingFaceApiKey, HuggingFaceError } from '../huggingface';
import { log } from '@/lib/logger';
import { safeErrorMessage } from '@/server/utils/safeError';
import { RequestValidationError } from '@/server/validators/security';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { getClinicNap } from '@/server/services/clinicNapService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 90;

export interface NapAutofillResult {
    clinicName: string;
    legalName: string;
    email: string;
    phonePrimary: string;
    phonePrimaryFormatted: string;
    phoneSecondary: string;
    phoneSecondaryFormatted: string;
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
    latitude: string;
    longitude: string;
    priceRange: string;
    foundingDate: string;
    mapUrl: string;
    logoUrl: string;
    openingHoursRaw: string;
    socialLinksRaw: string;
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const apiKey = await getHuggingFaceApiKey();
    if (!apiKey) {
        return NextResponse.json(
            { success: false, error: 'Hugging Face API key not configured.' },
            { status: 503 }
        );
    }

    const nap = await getClinicNap();

    const contextJson = JSON.stringify(
        {
            name: nap.name,
            legalName: nap.legalName,
            email: nap.email,
            phonePrimary: nap.phone,
            phonePrimaryFormatted: nap.phoneFormatted,
            phoneSecondary: nap.phone2,
            phoneSecondaryFormatted: nap.phone2Formatted,
            streetAddress: nap.address.streetAddress,
            addressLocality: nap.address.addressLocality,
            addressRegion: nap.address.addressRegion,
            postalCode: nap.address.postalCode,
            addressCountry: nap.address.addressCountry,
            latitude: nap.geo.latitude,
            longitude: nap.geo.longitude,
            priceRange: nap.priceRange,
            foundingDate: nap.foundingDate,
            mapUrl: nap.mapUrl,
            logoUrl: nap.logo,
            openingHours: nap.openingHours,
            socialLinks: nap.socialLinks,
        },
        null,
        2
    );

    const prompt = `You are a medical clinic data quality agent for Art Medical Center AMC (Szczecin, Poland).

Your task: review the clinic NAP (Name, Address, Phone) data below, normalise any inconsistencies, and return the corrected data as a valid JSON object.

RULES
1. Return ONLY a valid JSON object — no prose, no markdown, no code fences.
2. E.164 phone format for phonePrimary / phoneSecondary (e.g. +48918202020).
3. Human-readable phone format for *Formatted fields (e.g. +48 91 820 20 20).
4. ISO 3166-1 alpha-2 for addressCountry (e.g. PL).
5. Decimal latitude/longitude as strings (e.g. "53.42266851384889").
6. priceRange uses $ symbols only (e.g. $$).
7. foundingDate is a 4-digit year string (e.g. "2013").
8. mapUrl must be a valid Google Maps URL if present; otherwise keep as-is.
9. logoUrl must be an absolute HTTPS URL; leave empty string if not valid.
10. openingHours: JSON array of {dayOfWeek: string|string[], opens: string, closes: string}.
11. socialLinks: JSON array of {platform: string, url: string}.
12. Do NOT invent data that is absent. Keep fields empty string when uncertain.
13. Return the corrected data using EXACTLY these field names.

CURRENT DATA:
${contextJson}

REQUIRED OUTPUT SHAPE:
{
  "clinicName": "",
  "legalName": "",
  "email": "",
  "phonePrimary": "",
  "phonePrimaryFormatted": "",
  "phoneSecondary": "",
  "phoneSecondaryFormatted": "",
  "streetAddress": "",
  "addressLocality": "",
  "addressRegion": "",
  "postalCode": "",
  "addressCountry": "",
  "latitude": "",
  "longitude": "",
  "priceRange": "",
  "foundingDate": "",
  "mapUrl": "",
  "logoUrl": "",
  "openingHours": [],
  "socialLinks": []
}`;

    try {
        const raw = (await callHuggingFaceWithRetries(apiKey, prompt, {
            maxOutputTokens: 1200,
            temperature: 0.05,
        })) as Record<string, unknown>;

        const asStr = (v: unknown, fallback = ''): string =>
            typeof v === 'string' ? v.trim() : fallback;

        const openingHours = Array.isArray(raw.openingHours) ? raw.openingHours : nap.openingHours;
        const socialLinks = Array.isArray(raw.socialLinks) ? raw.socialLinks : nap.socialLinks;

        const result: NapAutofillResult = {
            clinicName: asStr(raw.clinicName, nap.name),
            legalName: asStr(raw.legalName, nap.legalName),
            email: asStr(raw.email, nap.email),
            phonePrimary: asStr(raw.phonePrimary, nap.phone),
            phonePrimaryFormatted: asStr(raw.phonePrimaryFormatted, nap.phoneFormatted),
            phoneSecondary: asStr(raw.phoneSecondary, nap.phone2 ?? ''),
            phoneSecondaryFormatted: asStr(raw.phoneSecondaryFormatted, nap.phone2Formatted ?? ''),
            streetAddress: asStr(raw.streetAddress, nap.address.streetAddress),
            addressLocality: asStr(raw.addressLocality, nap.address.addressLocality),
            addressRegion: asStr(raw.addressRegion, nap.address.addressRegion),
            postalCode: asStr(raw.postalCode, nap.address.postalCode),
            addressCountry: asStr(raw.addressCountry, nap.address.addressCountry),
            latitude: asStr(raw.latitude, String(nap.geo.latitude)),
            longitude: asStr(raw.longitude, String(nap.geo.longitude)),
            priceRange: asStr(raw.priceRange, nap.priceRange),
            foundingDate: asStr(raw.foundingDate, nap.foundingDate),
            mapUrl: asStr(raw.mapUrl, nap.mapUrl),
            logoUrl: asStr(raw.logoUrl, nap.logo),
            openingHoursRaw: JSON.stringify(openingHours, null, 2),
            socialLinksRaw: JSON.stringify(socialLinks, null, 2),
        };

        log.info('NAP autofill completed', { route: '/api/ai/nap-autofill', adminId: auth.user.id });

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof ZodError) {
            return validationErrorResponse({
                route: '/api/ai/nap-autofill',
                message: 'Validation error',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        if (error instanceof RequestValidationError) {
            return validationErrorResponse({
                route: '/api/ai/nap-autofill',
                message: error.message,
                issues: error.issues,
                status: error.statusCode,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        const message = safeErrorMessage(error, 'NAP autofill failed');
        log.error('AI NAP autofill error', { route: '/api/ai/nap-autofill', error: message });

        let status = 502;
        if (error instanceof HuggingFaceError) {
            switch (error.code) {
                case 'rate_limit': status = 429; break;
                case 'timeout': status = 504; break;
                default: status = 502;
            }
        }

        return NextResponse.json({ success: false, error: message }, { status });
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/ai/nap-autofill' });
export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
