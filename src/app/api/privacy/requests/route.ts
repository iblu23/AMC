import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../lib/withErrorHandling';
import { log } from '@/lib/logger';
import { requireAdminRole } from '../../_lib/adminAuth';
import { createSafeLogContext } from '@/lib/safeLogContext';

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
        const auth = await requireAdminRole(request);
        if (!auth.allowed) return auth.response;

        const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

        return NextResponse.json({
            success: true,
            data: {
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
                },
                polishHealthcareCompliance: {
                    patientRightsAndMedicalDocumentationLaw: true,
                    healthcareInfoSystemLaw: true,
                    medicalRecordRetentionYears: {
                        minimum: 20,
                        maximum: 30,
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
            ...createSafeLogContext(
                {
                    route: '/api/privacy/requests',
                    requestId,
                },
                {
                    requestReference,
                    requestType: payload.data.requestType,
                },
                ['requestReference', 'requestType']
            ),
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
