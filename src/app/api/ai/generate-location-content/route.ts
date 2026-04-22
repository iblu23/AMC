/**
 * AI Location Content Generation API
 *
 * Generates E-E-A-T compliant, location-aware content for medical procedures,
 * staff profiles, and other content types using AI with medical disclaimers.
 *
 * @path /api/ai/generate-location-content
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';
import {
    assertNoPromptInjection,
    RequestValidationError,
    sanitizeMultilineText,
} from '@/server/validators/security';
import { validationErrorResponse } from '@/server/utils/validationResponses';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Types
interface LocationRow {
    id: number;
    name: string;
    slug: string;
    country: string;
    region: string | null;
    distance_from_clinic_km: number | null;
    parking_info: string | null;
    public_transport_info: string | null;
    accommodation_info: string | null;
    nearby_landmarks: string[] | null;
}

interface ProcedureRow {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    detailed_description: string | null;
    category: string | null;
    preparations: string | null;
    recovery_time: string | null;
    contraindications: string | null;
}

interface StaffRow {
    id: number;
    name: string;
    slug: string;
    title: string;
    specialization: string | null;
    bio: string | null;
}

interface GenerateRequest {
    entityType: 'procedure' | 'staff' | 'news' | 'patient_content';
    entityId: number;
    locationId: number;
    contentType: 'full_page' | 'summary' | 'faq' | 'meta' | 'testimonial_prompt';
    customInstructions?: string;
    generateQueue?: boolean; // Add to queue instead of generating immediately
    templateVariables?: {
        locationTravelContext?: string;
        clinicalTeam?: string;
        clinicFacts?: string;
        procedureDetails?: string;
        procedurePricing?: string;
        clinicalEvidence?: string;
        secondaryKeywords?: string;
        contentLanguage?: string;
        locationCurrency?: string;
    };
}

interface GenerateResponse {
    content: string;
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string[];
    faqs?: Array<{ question: string; answer: string }>;
    readingLevel?: string;
    wordCount?: number;
    medicalDisclaimer: string;
}

const generateRequestSchema = z.object({
    entityType: z.enum(['procedure', 'staff', 'news', 'patient_content']),
    entityId: z.coerce.number().int().positive(),
    locationId: z.coerce.number().int().positive(),
    contentType: z.enum(['full_page', 'summary', 'faq', 'meta', 'testimonial_prompt']),
    customInstructions: z
        .string()
        .max(3000)
        .transform((value) => sanitizeMultilineText(value, 3000))
        .optional(),
    generateQueue: z.boolean().optional(),
    templateVariables: z
        .object({
            locationTravelContext: z.string().max(4000).optional(),
            clinicalTeam: z.string().max(4000).optional(),
            clinicFacts: z.string().max(4000).optional(),
            procedureDetails: z.string().max(4000).optional(),
            procedurePricing: z.string().max(4000).optional(),
            clinicalEvidence: z.string().max(4000).optional(),
            secondaryKeywords: z.string().max(2000).optional(),
            contentLanguage: z.string().max(120).optional(),
            locationCurrency: z.string().max(120).optional(),
        })
        .optional(),
});

// Medical disclaimer template
const MEDICAL_DISCLAIMER = `
**Medical Disclaimer:** The information provided on this page is for educational purposes only and does not constitute medical advice. Individual results may vary. Please consult with a qualified healthcare provider to determine if this procedure is appropriate for your specific situation. All surgical procedures carry risks and potential complications that will be discussed during your consultation.
`;

// E-E-A-T content guidelines
const EEAT_GUIDELINES = `
Content must demonstrate:
- **Experience**: Include real patient outcomes, specific procedural details, and surgeon expertise
- **Expertise**: Content reviewed by board-certified medical professionals
- **Authoritativeness**: Reference medical literature, professional affiliations, and credentials
- **Trustworthiness**: Transparent about risks, recovery times, and realistic expectations
`;

// Prompt templates
const PROMPT_TEMPLATES: Record<string, string> = {
    procedure_full_page: `You are a senior medical copywriter specializing in plastic surgery and aesthetic medicine for Art Medical Center in Szczecin, Poland.

Generate comprehensive, SEO-optimized content for {{PROCEDURE_NAME}} targeting patients from {{LOCATION_NAME}}, {{LOCATION_COUNTRY}}.

CONTEXT:
- Procedure: {{PROCEDURE_NAME}}
- Target Location: {{LOCATION_NAME}} ({{DISTANCE_KM}} km from Szczecin)
- Clinic: Art Medical Center, Szczecin, Poland
- Language: Polish (but maintain medical terminology in Latin/English where standard)

CONTENT REQUIREMENTS:
1. Opening paragraph highlighting why {{LOCATION_NAME}} patients choose AMC
2. Procedure overview in accessible medical language
3. Preparation instructions with travel considerations from {{LOCATION_NAME}}
4. Recovery timeline and local accommodation options
5. Transportation options (parking, public transport from {{LOCATION_NAME}})
6. Insurance and payment information
7. Call to action with contact information

{{PARKING_INFO}}
{{TRANSPORT_INFO}}
{{ACCOMMODATION_INFO}}

${EEAT_GUIDELINES}

Generate approximately 800-1200 words. Include natural keyword variations for SEO.`,

    procedure_summary:
        'Write a compelling 150-200 word summary for {{PROCEDURE_NAME}} targeting patients from {{LOCATION_NAME}}. Highlight convenience for {{LOCATION_NAME}} residents, travel distance ({{DISTANCE_KM}} km), and key benefits.',

    procedure_meta: `Generate SEO metadata for {{PROCEDURE_NAME}} in {{LOCATION_NAME}}:
- Meta title (50-60 characters)
- Meta description (150-160 characters)
- 5-8 relevant keywords`,

    procedure_faq: `Generate 5-7 FAQs for {{PROCEDURE_NAME}} specifically for patients traveling from {{LOCATION_NAME}}. Include questions about:
- Travel and accommodation
- Parking at the clinic
- Public transport connections
- Recovery accommodation options
- Insurance coverage in {{LOCATION_COUNTRY}}
- Follow-up visit logistics

Format as JSON array with "question" and "answer" fields.`,

    staff_bio: `Enhance the bio for Dr. {{STAFF_NAME}}, {{STAFF_TITLE}} at Art Medical Center, for patients from {{LOCATION_NAME}}. 

Include:
- Relevance to {{LOCATION_NAME}} patients
- Specializations that benefit international/regional patients
- Languages spoken (if beneficial for {{LOCATION_COUNTRY}} patients)
- Professional credentials and experience

Original bio: {{STAFF_BIO}}`,
};

// Helper: Build prompt from template
function buildPrompt(
    template: string,
    variables: Record<string, string | number | undefined>
): string {
    let prompt = template;
    for (const [key, value] of Object.entries(variables)) {
        const placeholder = `{{${key.toUpperCase()}}}`;
        prompt = prompt.replace(new RegExp(placeholder, 'g'), String(value ?? ''));
    }
    return prompt;
}

// Helper: Fetch entity data
async function fetchEntityData(
    entityType: string,
    entityId: number
): Promise<ProcedureRow | StaffRow | null> {
    switch (entityType) {
        case 'procedure': {
            const { rows } = await query<ProcedureRow>(
                `SELECT id, name, slug, description, detailed_description, category,
                        preparations, recovery_time, contraindications
                 FROM procedures WHERE id = $1`,
                [entityId]
            );
            return rows[0] ?? null;
        }
        case 'staff': {
            const { rows } = await query<StaffRow>(
                `SELECT id, name, slug, title, specialization, bio
                 FROM staff WHERE id = $1`,
                [entityId]
            );
            return rows[0] ?? null;
        }
        default:
            return null;
    }
}

// Helper: Fetch location data
async function fetchLocationData(locationId: number): Promise<LocationRow | null> {
    const { rows } = await query<LocationRow>(
        `SELECT id, name, slug, country, region, distance_from_clinic_km,
                parking_info, public_transport_info, accommodation_info, nearby_landmarks
         FROM locations WHERE id = $1`,
        [locationId]
    );
    return rows[0] ?? null;
}

// POST /api/ai/generate-location-content
export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdminRole(request);
        if (!auth.allowed) return auth.response;

        const parsedBody = generateRequestSchema.safeParse(
            (await request.json()) as GenerateRequest
        );
        if (!parsedBody.success) {
            return validationErrorResponse({
                route: '/api/ai/generate-location-content',
                message: 'Invalid AI content generation payload',
                status: 400,
                issues: parsedBody.error.issues.map((issue) => ({
                    field: issue.path.join('.') || 'payload',
                    message: issue.message,
                })),
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }
        const body = parsedBody.data;

        try {
            assertNoPromptInjection({
                customInstructions: body.customInstructions,
                entityType: body.entityType,
                contentType: body.contentType,
            });
        } catch (error) {
            if (error instanceof RequestValidationError) {
                return validationErrorResponse({
                    route: '/api/ai/generate-location-content',
                    message: error.message,
                    status: error.statusCode,
                    issues: error.issues,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            throw error;
        }

        // Fetch location data
        const location = await fetchLocationData(body.locationId);
        if (!location) {
            return NextResponse.json(
                { success: false, error: 'Location not found' },
                { status: 404 }
            );
        }

        // Fetch entity data
        const entity = await fetchEntityData(body.entityType, body.entityId);
        if (!entity) {
            return NextResponse.json(
                { success: false, error: 'Entity not found' },
                { status: 404 }
            );
        }

        // If generateQueue is true, add to queue and return
        if (body.generateQueue) {
            const templateKey = `${body.entityType}_${body.contentType === 'full_page' ? 'full_page' : body.contentType}`;
            const promptTemplate =
                PROMPT_TEMPLATES[templateKey] ?? PROMPT_TEMPLATES.procedure_full_page;

            const { rows } = await query(
                `INSERT INTO ai_content_queue (
                        entity_type, entity_id, location_id, task_type,
                        prompt_template, custom_instructions, status
                    ) VALUES ($1, $2, $3, $4, $5, $6, 'pending')
                    RETURNING id`,
                [
                    body.entityType,
                    body.entityId,
                    body.locationId,
                    `${body.entityType}_${body.contentType}`,
                    promptTemplate,
                    body.customInstructions ?? null,
                ]
            );

            logger.info('Added AI content generation to queue', {
                queueId: rows[0].id,
                entityType: body.entityType,
                entityId: body.entityId,
                locationId: body.locationId,
            });

            return NextResponse.json({
                success: true,
                data: {
                    queued: true,
                    queueId: rows[0].id,
                    message: 'Content generation queued for processing',
                },
            });
        }

        // For demo/simulation purposes, generate placeholder content
        // In production, this would call an AI service (OpenAI, Anthropic, etc.)
        const entityName = 'name' in entity ? entity.name : '';
        const locationName = location.name;
        const distance = location.distance_from_clinic_km ?? '?';
        const templateVariables = {
            procedure_name: entityName,
            location_name: locationName,
            location_country: location.country,
            distance_km: distance,
            parking_info: location.parking_info ? `Parking: ${location.parking_info}` : '',
            transport_info: location.public_transport_info
                ? `Transport: ${location.public_transport_info}`
                : '',
            accommodation_info: location.accommodation_info
                ? `Accommodation: ${location.accommodation_info}`
                : '',
            location_travel_context: body.templateVariables?.locationTravelContext?.trim() || '',
            clinical_team: body.templateVariables?.clinicalTeam?.trim() || '',
            clinic_facts: body.templateVariables?.clinicFacts?.trim() || '',
            procedure_details: body.templateVariables?.procedureDetails?.trim() || '',
            procedure_pricing: body.templateVariables?.procedurePricing?.trim() || '',
            clinical_evidence: body.templateVariables?.clinicalEvidence?.trim() || '',
            secondary_keywords: body.templateVariables?.secondaryKeywords?.trim() || '',
            content_language: body.templateVariables?.contentLanguage?.trim() || '',
            location_currency: body.templateVariables?.locationCurrency?.trim() || '',
        };

        let generatedContent = '';
        let metaTitle = '';
        let metaDescription = '';
        let keywords: string[] = [];
        let faqs: Array<{ question: string; answer: string }> = [];

        switch (body.contentType) {
            case 'full_page':
                generatedContent = buildPrompt(
                    PROMPT_TEMPLATES.procedure_full_page,
                    templateVariables
                );
                // In production, this would be replaced with actual AI output
                generatedContent =
                    `## ${entityName} w Art Medical Center - dla pacjentów z ${locationName}\n\n` +
                    `Art Medical Center w Szczecinie z przyjemnością obsługuje pacjentów z ${locationName} ` +
                    `(${distance} km od kliniki). Nasz zespół doświadczonych chirurgów plastycznych oferuje ` +
                    `najwyższą jakość zabiegów ${entityName} w przyjaznej atmosferze.\n\n` +
                    `### Dlaczego pacjenci z ${locationName} wybierają AMC?\n\n` +
                    `- Dogodna lokalizacja (${distance} km od granicy)\n` +
                    `- Konkurencyjne ceny w porównaniu do klinik w ${location.country}\n` +
                    '- Doświadczony zespół specjalistów\n' +
                    '- Kompleksowa opieka przed i po zabiegu\n\n' +
                    `${MEDICAL_DISCLAIMER}`;
                break;

            case 'summary':
                generatedContent =
                    `Pacjenci z ${locationName} (${distance} km) mogą skorzystać z zabiegu ${entityName} ` +
                    'w Art Medical Center. Oferujemy konkurencyjne ceny, doświadczonych lekarzy i pełną opiekę.';
                break;

            case 'meta':
                metaTitle = `${entityName} ${locationName} | Art Medical Center Szczecin`;
                metaDescription =
                    `Profesjonalny zabieg ${entityName} dla pacjentów z ${locationName}. ` +
                    `Art Medical Center Szczecin - ${distance} km. Bezpłatna konsultacja.`;
                keywords = [
                    entityName.toLowerCase(),
                    locationName.toLowerCase(),
                    'chirurgia plastyczna',
                    'zabieg',
                    'szczecin',
                    'klinika',
                ];
                break;

            case 'faq':
                faqs = [
                    {
                        question: `Jak dojechać z ${locationName} do Art Medical Center?`,
                        answer: location.public_transport_info
                            ? `Z ${locationName} (${distance} km) można dojechać ${location.public_transport_info}. `
                            : `Z ${locationName} (${distance} km) najlepiej dojechać samochodem lub pociągiem do Szczecina. ` +
                              'Klinika znajduje się przy ul. Langiewicza 28/U1.',
                    },
                    {
                        question: `Gdzie mogę zaparkować przyjeżdżając z ${locationName}?`,
                        answer: location.parking_info
                            ? location.parking_info
                            : 'Przy klinice dostępny jest parking dla pacjentów. ' +
                              'Dodatkowo w okolicy znajdują się miejsca parkingowe na ulicy.',
                    },
                    {
                        question: `Czy potrzebuję noclegu po zabiegu ${entityName}?`,
                        answer:
                            'Zalecamy pozostanie w Szczecinie przez 1-2 noce po zabiegu. ' +
                            location.accommodation_info
                                ? `Polecane opcje noclegowe: ${location.accommodation_info}`
                                : 'Pomożemy znaleźć odpowiedni nocleg w pobliżu kliniki.',
                    },
                    {
                        question: `Czy zabieg ${entityName} jest refundowany w ${location.country}?`,
                        answer:
                            'Zabiegi estetyczne zazwyczaj nie są refundowane. ' +
                            'Zalecamy sprawdzenie możliwości zwrotu kosztów w waszej ubezpieczalni zdrowotnej. ' +
                            'Wystawiamy faktury VAT na życzenie.',
                    },
                ];
                break;

            case 'testimonial_prompt':
                generatedContent =
                    `Napisz krótką opinię pacjenta z ${locationName}, który przeszedł zabieg ${entityName} ` +
                    'w Art Medical Center. Podkreśl doświadczenie, profesjonalizm personelu i rezultaty. ' +
                    'Maksymalnie 150 słów, naturalny ton.';
                break;
        }

        // Build response
        const response: GenerateResponse = {
            content: generatedContent,
            medicalDisclaimer: MEDICAL_DISCLAIMER.trim(),
        };

        if (metaTitle) response.metaTitle = metaTitle;
        if (metaDescription) response.metaDescription = metaDescription;
        if (keywords.length) response.keywords = keywords;
        if (faqs.length) response.faqs = faqs;

        // Estimate reading level and word count
        if (generatedContent) {
            const wordCount = generatedContent.split(/\s+/).length;
            response.wordCount = wordCount;
            response.readingLevel = wordCount > 800 ? 'intermediate' : 'easy';
        }

        logger.info('Generated location-aware content', {
            entityType: body.entityType,
            entityId: body.entityId,
            locationId: body.locationId,
            contentType: body.contentType,
        });

        return NextResponse.json({
            success: true,
            data: response,
        });
    },
    { route: '/api/ai/generate-location-content' }
);
