import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { log } from '@/lib/logger';
import { escapeHtml } from '@/lib/security/html';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE } from '@/server/utils/safeError';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import { query } from '@/db/drizzle';
import { getSafeErrorLogDetails } from '@/lib/safeErrorLog';
import { createSafeLogContext } from '@/lib/safeLogContext';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const monetarySchema = z.object({
    amount: z.number().finite().nonnegative(),
    currency: z.string().trim().min(1).max(10),
});

const dossierSchema = z.object({
    generatedAt: z.string().trim().min(1).max(128),
    medical: z.object({
        procedure: z.string().trim().min(1).max(300),
        complexity: z.string().trim().min(1).max(128),
        urgency: z.string().trim().min(1).max(128),
    }),
    destination: z.object({
        clinic: z.string().trim().min(1).max(300),
        city: z.string().trim().min(1).max(128),
        country: z.string().trim().min(1).max(128),
    }),
    schedule: z.object({
        arrival: z.string().trim().min(1).max(64),
        departure: z.string().trim().min(1).max(64),
        preOpDays: z.number().int().min(0).max(365),
        postOpDays: z.number().int().min(0).max(365),
    }),
    mobility: z.object({
        destinationLocationCode: z.string().trim().min(1).max(10),
    }),
    costBreakdown: z.object({
        medical: monetarySchema,
        accommodation: monetarySchema,
        groundTransport: monetarySchema,
        visaFees: monetarySchema,
        insurance: monetarySchema,
        conciergeServices: monetarySchema,
        carbonOffset: monetarySchema,
        subtotal: monetarySchema,
        taxesAndFees: monetarySchema,
        total: monetarySchema,
        localCurrencyTotal: monetarySchema,
    }),
});

const requestSchema = z.object({
    dossier: dossierSchema,
});

function stripControlCharacters(value: string): string {
    return Array.from(value)
        .filter((character) => {
            const code = character.charCodeAt(0);
            return code >= 32 && code !== 127;
        })
        .join('');
}

function sanitizeEmailText(value: string): string {
    return stripControlCharacters(value).replace(/\s+/g, ' ').trim();
}

let auditTableReady = false;

async function ensureAuditTable(): Promise<void> {
    if (auditTableReady) {
        return;
    }

    await query(`
        CREATE TABLE IF NOT EXISTS admin_audit_log (
            id SERIAL PRIMARY KEY,
            event_type TEXT NOT NULL,
            request_id TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT NOW(),
            metadata JSONB
        )
    `);

    await query(
        'CREATE INDEX IF NOT EXISTS admin_audit_log_event_type_idx ON admin_audit_log(event_type)'
    );
    await query(
        'CREATE INDEX IF NOT EXISTS admin_audit_log_created_at_idx ON admin_audit_log(created_at)'
    );

    auditTableReady = true;
}

async function writeAuditLog(requestId: string, status: 'sent' | 'send_failed'): Promise<void> {
    try {
        await ensureAuditTable();
        await query(
            `INSERT INTO admin_audit_log (event_type, request_id, status, metadata)
             VALUES ($1, $2, $3, $4::jsonb)`,
            [
                'medical_travel_dossier_email',
                requestId,
                status,
                JSON.stringify({ route: '/api/medical-travel/dossier/email' }),
            ]
        );
    } catch (error) {
        const safeError = getSafeErrorLogDetails(error);
        log.warn('Failed to write admin audit log for dossier email', {
            ...createSafeLogContext(
                {
                    route: '/api/medical-travel/dossier/email',
                    requestId,
                },
                safeError,
                ['errorName', 'errorMessage', 'errorCode', 'statusCode']
            ),
        });
    }
}

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
        const auth = await requireAdminRole(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `medical-travel:dossier-email:${auth.user.id}:${clientIp}`,
            limit: 5,
            windowMs: 60_000,
        });

        if (!rateLimit.allowed) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Too many requests. Please try again later.',
                },
                {
                    status: 429,
                    headers: {
                        'x-request-id': requestId,
                        'Retry-After': String(rateLimit.retryAfterSeconds),
                    },
                }
            );
        }

        const smtpHost = process.env.SMTP_HOST?.trim();
        const smtpPortRaw = process.env.SMTP_PORT?.trim();
        const smtpUser = process.env.SMTP_USER?.trim();
        const smtpPass = process.env.SMTP_PASS;
        const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;
        const recipient =
            process.env.MEDICAL_TRAVEL_DOSSIER_EMAIL?.trim() || process.env.CONTACT_EMAIL?.trim();

        const smtpPort = smtpPortRaw ? Number.parseInt(smtpPortRaw, 10) : 587;

        if (
            !smtpHost ||
            !smtpPort ||
            Number.isNaN(smtpPort) ||
            !smtpUser ||
            !smtpPass ||
            !smtpFrom ||
            !recipient
        ) {
            log.warn('Medical travel dossier email unavailable due to missing SMTP config', {
                route: '/api/medical-travel/dossier/email',
                requestId,
            });

            return NextResponse.json(
                {
                    success: false,
                    error: PUBLIC_SERVICE_UNAVAILABLE_MESSAGE,
                },
                {
                    status: 503,
                    headers: { 'x-request-id': requestId },
                }
            );
        }

        const json = await request.json().catch(() => null);
        const parsed = requestSchema.safeParse(json);

        if (!parsed.success) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid dossier payload',
                },
                {
                    status: 400,
                    headers: { 'x-request-id': requestId },
                }
            );
        }

        const { dossier } = parsed.data;
        const procedureLabel = sanitizeEmailText(dossier.medical.procedure);
        const clinicLabel = sanitizeEmailText(dossier.destination.clinic);
        const cityLabel = sanitizeEmailText(dossier.destination.city);
        const countryLabel = sanitizeEmailText(dossier.destination.country);
        const arrivalLabel = sanitizeEmailText(dossier.schedule.arrival);
        const departureLabel = sanitizeEmailText(dossier.schedule.departure);
        const generatedAtLabel = sanitizeEmailText(dossier.generatedAt);
        const transport = nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort,
            secure: smtpPort === 465,
            auth: {
                user: smtpUser,
                pass: smtpPass,
            },
        });

        const totalLabel = sanitizeEmailText(
            `${dossier.costBreakdown.total.amount} ${dossier.costBreakdown.total.currency}`
        );
        const subject = sanitizeEmailText(
            `Medical Travel Dossier • ${procedureLabel} • ${clinicLabel}`
        ).slice(0, 255);

        try {
            await transport.sendMail({
                from: smtpFrom,
                to: recipient,
                subject,
                text: [
                    'New medical travel dossier generated.',
                    `Procedure: ${procedureLabel}`,
                    `Clinic: ${clinicLabel} (${cityLabel}, ${countryLabel})`,
                    `Dates: ${arrivalLabel} → ${departureLabel}`,
                    `Total: ${totalLabel}`,
                    `Generated at: ${generatedAtLabel}`,
                ].join('\n'),
                html: `
                    <h2>Medical Travel Dossier</h2>
                    <p><strong>Procedure:</strong> ${escapeHtml(procedureLabel)}</p>
                    <p><strong>Clinic:</strong> ${escapeHtml(clinicLabel)} (${escapeHtml(cityLabel)}, ${escapeHtml(countryLabel)})</p>
                    <p><strong>Dates:</strong> ${escapeHtml(arrivalLabel)} → ${escapeHtml(departureLabel)}</p>
                    <p><strong>Total:</strong> ${escapeHtml(totalLabel)}</p>
                    <p><strong>Generated at:</strong> ${escapeHtml(generatedAtLabel)}</p>
                `,
                attachments: [
                    {
                        filename: `amc-travel-dossier-${new Date().toISOString().slice(0, 10)}.json`,
                        content: JSON.stringify(dossier, null, 2),
                        contentType: 'application/json',
                    },
                ],
            });
        } catch (error) {
            await writeAuditLog(requestId, 'send_failed');
            throw error;
        }

        await writeAuditLog(requestId, 'sent');

        return NextResponse.json(
            {
                success: true,
                data: {
                    sent: true,
                },
            },
            {
                status: 200,
                headers: { 'x-request-id': requestId },
            }
        );
    },
    { route: '/api/medical-travel/dossier/email' }
);

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
