import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { ZodError } from 'zod';
import { PERMISSIONS, requirePermission } from '../../auth';
import { bookingIdParamSchema, bookingStatusUpdateSchema } from '@/server/validators/booking';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import {
    rateLimitErrorResponse,
    validationErrorResponse,
    zodIssues,
} from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { createHash, randomBytes } from 'crypto';
import { db } from '@/db/drizzle';
import { reviewRequests, reviewAutomationConfig } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { log as logger } from '@/lib/logger';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const PUT = withErrorHandling(
    async (request: NextRequest, { params }: { params: { id: string } }) => {
        const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_EDIT);
        if (!auth.allowed) return auth.response;

        try {
            const clientIp = getClientIp(request);
            const rateLimit = checkRateLimit({
                key: `bookings:status-update:${clientIp}`,
                limit: 60,
                windowMs: 60_000,
            });

            if (!rateLimit.allowed) {
                return rateLimitErrorResponse({
                    route: '/api/bookings/[id]/status',
                    retryAfterSeconds: rateLimit.retryAfterSeconds,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const parsedParams = bookingIdParamSchema.parse(params);
            const parsedBody = bookingStatusUpdateSchema.parse(await request.json());
            const { status } = parsedBody;

            const { rows: existing } = await query('SELECT id FROM bookings WHERE id = $1', [
                parsedParams.id,
            ]);
            if (!existing[0]) {
                return NextResponse.json(
                    { success: false, error: 'Booking not found' },
                    { status: 404 }
                );
            }

            await query(
                'UPDATE bookings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                [status, parsedParams.id]
            );

            const { rows } = await query('SELECT * FROM bookings WHERE id = $1', [parsedParams.id]);

            // ── Review-request automation trigger ─────────────────────────────
            if (status === 'completed') {
                const booking = rows[0] as { customer_email?: string } | undefined;
                const email = booking?.customer_email;
                if (email) {
                    // Fire-and-forget: don't let failures block the response
                    void (async () => {
                        try {
                            const config = await db
                                .select()
                                .from(reviewAutomationConfig)
                                .where(eq(reviewAutomationConfig.id, 1))
                                .limit(1);
                            const cfg = config[0];
                            // Only queue if automation is enabled
                            if (!cfg?.isEnabled) return;

                            const emailHash = createHash('sha256').update(email).digest('hex');

                            // Check how many requests already exist for this email
                            const existing = await db
                                .select()
                                .from(reviewRequests)
                                .where(eq(reviewRequests.patientEmailHash, emailHash));

                            const maxRequests = cfg.maxRequestsPerPatient ?? 2;
                            if (existing.length >= maxRequests) return;

                            const unsubscribeToken = randomBytes(32).toString('hex');

                            await db.insert(reviewRequests).values({
                                bookingId: parseInt(parsedParams.id, 10) || null,
                                patientEmailHash: emailHash,
                                channel: 'email',
                                status: 'pending',
                                gdprConsentConfirmed: cfg.requireGdprMarketing ? 0 : 1,
                                unsubscribeToken,
                            });

                            logger.info('Review request queued', {
                                bookingId: parsedParams.id,
                            });
                        } catch (err) {
                            logger.error('Failed to queue review request', { err });
                        }
                    })();
                }
            }

            return NextResponse.json({ success: true, data: rows[0] });
        } catch (error) {
            if (error instanceof ZodError) {
                return validationErrorResponse({
                    route: '/api/bookings/[id]/status',
                    message: 'Invalid status update payload',
                    issues: zodIssues(error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            throw error;
        }
    },
    {
        route: '/api/bookings/[id]/status',
    }
);

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
