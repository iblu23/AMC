import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../lib/withErrorHandling';
import { log } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const requestTypeSchema = z.enum([
    'access',
    'rectification',
    'erasure',
    'restriction',
    'portability',
    'objection',
    'withdraw_consent',
]);

const submitRequestSchema = z.object({
    requestType: requestTypeSchema,
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(254),
    phone: z.string().trim().max(32).optional(),
    country: z.string().trim().max(64).optional(),
    locale: z.enum(['pl', 'en', 'de']).optional(),
    details: z.string().trim().max(4000).optional(),
    consentToIdentityVerification: z.boolean(),
});

function createRequestReference(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = crypto.randomUUID().split('-')[0].toUpperCase();
    return `DSR-${timestamp}-${random}`;
}

function createDueDate(days: number): string {
    const dueDate = new Date();
    dueDate.setUTCDate(dueDate.getUTCDate() + days);
    return dueDate.toISOString();
}

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

        return NextResponse.json({
            success: true,
            data: {
                lawfulBases: [
                    'consent',
                    'contract',
                    'legal_obligation',
                    'vital_interests',
                    'public_task',
                    'legitimate_interests',
                ],
                specialCategoryBases: [
                    'explicit_consent',
                    'healthcare_treatment',
                    'public_health',
                    'legal_claims',
                ],
                dataSubjectRights: [
                    'access',
                    'rectification',
                    'erasure',
                    'restriction',
                    'portability',
                    'objection',
                    'withdraw_consent',
                ],
                requestSlaDays: 30,
                dpo: {
                    assigned: Boolean(process.env.GDPR_DPO_EMAIL),
                    contactEmail: process.env.GDPR_DPO_EMAIL ?? null,
                },
                polishHealthcareCompliance: {
                    patientRightsAndMedicalDocumentationLaw: true,
                    healthcareInfoSystemLaw: true,
                    emrInteroperabilityStandards: ['HL7 CDA', 'HL7 FHIR'],
                    applicableStandardsAndCertifications: {
                        context:
                            'Often required by enterprise clients in Poland, while not always explicitly mandated by statute.',
                        standards: [
                            {
                                code: 'ISO/IEC 27001',
                                title: 'Information Security Management',
                                relevance: 'de_facto_standard_for_saas',
                                commonlyRequiredByEnterpriseClientsInPoland: true,
                                legallyMandatoryInPoland: false,
                                status: process.env.ISO_27001_STATUS ?? 'not_certified',
                            },
                            {
                                code: 'ISO/IEC 27701',
                                title: 'Privacy Information Management (GDPR alignment)',
                                relevance: 'privacy_governance_extension_to_iso_27001',
                                commonlyRequiredByEnterpriseClientsInPoland: true,
                                legallyMandatoryInPoland: false,
                                status: process.env.ISO_27701_STATUS ?? 'not_certified',
                            },
                            {
                                code: 'ISO 9001',
                                title: 'Quality Management',
                                relevance: 'quality_management_assurance',
                                commonlyRequiredByEnterpriseClientsInPoland: true,
                                legallyMandatoryInPoland: false,
                                status: process.env.ISO_9001_STATUS ?? 'not_certified',
                            },
                        ],
                        industryCodesOfConduct: {
                            relevantToHealthDataSecurity: true,
                            examples: ['Healthcare GDPR Code of Conduct (where applicable)'],
                            participationStatus:
                                process.env.GDPR_HEALTHCARE_CODE_OF_CONDUCT_STATUS ??
                                'under_review',
                        },
                    },
                    medicalRecordRetentionYears: {
                        minimum: 20,
                        maximum: 30,
                    },
                    leastPrivilegeAccessControl: true,
                    healthcareGdprCodeOfConduct: {
                        exists: true,
                        participationStatus:
                            process.env.GDPR_HEALTHCARE_CODE_OF_CONDUCT_STATUS ?? 'under_review',
                    },
                },
            },
            requestId,
        });
    },
    { route: '/api/privacy/requests' }
);

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
        const payload = submitRequestSchema.safeParse(await request.json());

        if (!payload.success) {
            return NextResponse.json(
                { success: false, error: 'Invalid request payload', requestId },
                { status: 400 }
            );
        }

        if (!payload.data.consentToIdentityVerification) {
            return NextResponse.json(
                { success: false, error: 'Identity verification consent is required', requestId },
                { status: 400 }
            );
        }

        const requestReference = createRequestReference();
        const dueAt = createDueDate(30);

        await query(
            `INSERT INTO gdpr_data_requests
            (request_reference, request_type, request_status, requester_full_name, requester_email,
             requester_phone, requester_country, preferred_locale, request_details, due_at)
         VALUES
            ($1, $2::gdpr_data_request_type, 'received'::gdpr_data_request_status, $3, $4, $5, $6, $7, $8, $9)`,
            [
                requestReference,
                payload.data.requestType,
                payload.data.fullName,
                payload.data.email,
                payload.data.phone ?? null,
                payload.data.country ?? null,
                payload.data.locale ?? null,
                payload.data.details ?? null,
                dueAt,
            ]
        );

        log.info('GDPR data request submitted', {
            route: '/api/privacy/requests',
            requestId,
            requestReference,
            requestType: payload.data.requestType,
        });

        return NextResponse.json(
            {
                success: true,
                data: {
                    requestReference,
                    requestStatus: 'received',
                    dueAt,
                },
                requestId,
            },
            { status: 201 }
        );
    },
    { route: '/api/privacy/requests' }
);
