import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { log } from '@/lib/logger';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import { query } from '@/db/drizzle';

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
        cabinClass: z.string().trim().min(1).max(64),
        originLocationCode: z.string().trim().min(1).max(10),
        destinationLocationCode: z.string().trim().min(1).max(10),
        selectedFlightOffer: z
            .object({
                id: z.string().trim().min(1).max(128),
                airlineCodes: z.array(z.string().trim().min(1).max(16)).max(10),
                route: z.string().trim().min(1).max(128),
                duration: z.string().trim().min(1).max(64),
                price: z.object({
                    total: z.string().trim().min(1).max(64),
                    currency: z.string().trim().min(1).max(10),
                }),
            })
            .nullable(),
    }),
    costBreakdown: z.object({
        medical: monetarySchema,
        flights: monetarySchema,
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
        log.warn('Failed to write admin audit log for dossier email', {
            route: '/api/medical-travel/dossier/email',
            requestId,
            error,
        });
    }
}

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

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
                    error: 'Email service is not configured',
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
        const transport = nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort,
            secure: smtpPort === 465,
            auth: {
                user: smtpUser,
                pass: smtpPass,
            },
        });

        const flightLine = dossier.mobility.selectedFlightOffer
            ? `${dossier.mobility.selectedFlightOffer.route} (${dossier.mobility.selectedFlightOffer.price.total} ${dossier.mobility.selectedFlightOffer.price.currency})`
            : 'Not selected';

        const subject = `Medical Travel Dossier • ${dossier.medical.procedure} • ${dossier.destination.clinic}`;

        try {
            await transport.sendMail({
                from: smtpFrom,
                to: recipient,
                subject,
                text: [
                    'New medical travel dossier generated.',
                    `Procedure: ${dossier.medical.procedure}`,
                    `Clinic: ${dossier.destination.clinic} (${dossier.destination.city}, ${dossier.destination.country})`,
                    `Dates: ${dossier.schedule.arrival} → ${dossier.schedule.departure}`,
                    `Selected flight: ${flightLine}`,
                    `Total: ${dossier.costBreakdown.total.amount} ${dossier.costBreakdown.total.currency}`,
                    `Generated at: ${dossier.generatedAt}`,
                ].join('\n'),
                html: `
                    <h2>Medical Travel Dossier</h2>
                    <p><strong>Procedure:</strong> ${dossier.medical.procedure}</p>
                    <p><strong>Clinic:</strong> ${dossier.destination.clinic} (${dossier.destination.city}, ${dossier.destination.country})</p>
                    <p><strong>Dates:</strong> ${dossier.schedule.arrival} → ${dossier.schedule.departure}</p>
                    <p><strong>Selected flight:</strong> ${flightLine}</p>
                    <p><strong>Total:</strong> ${dossier.costBreakdown.total.amount} ${dossier.costBreakdown.total.currency}</p>
                    <p><strong>Generated at:</strong> ${dossier.generatedAt}</p>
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
