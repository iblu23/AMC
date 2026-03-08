import { NextRequest, NextResponse } from 'next/server';
import { log } from '@/lib/logger';
import { withErrorHandling } from '../../../../lib/withErrorHandling';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import {
    ContactMessagesDomainError,
    submitContactMessage,
} from '@/server/services/contactMessagesService';
import { submitContactMessageSchema } from '@/server/validators/contactMessages';

export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const requestId = request.headers.get('x-request-id') ?? 'unknown';
        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `contact:${clientIp}`,
            limit: 5,
            windowMs: 10 * 60_000,
        });

        if (!rateLimit.allowed) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Too many requests. Please try again later.',
                    code: 'rate_limited',
                },
                {
                    status: 429,
                    headers: {
                        'Retry-After': String(rateLimit.retryAfterSeconds),
                    },
                }
            );
        }

        const parsed = submitContactMessageSchema.safeParse(await request.json());

        if (!parsed.success) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid contact form submission.',
                    code: 'invalid_input',
                },
                { status: 400 }
            );
        }

        try {
            const data = await submitContactMessage(parsed.data, {
                ipAddress: clientIp === 'unknown' ? null : clientIp,
                userAgent: request.headers.get('user-agent'),
            });

            log.info('Contact message stored', {
                route: '/api/contact',
                requestId,
                messageId: data.id,
                status: data.status,
            });

            return NextResponse.json(
                {
                    success: true,
                    data: {
                        id: data.id,
                        status: data.status,
                    },
                },
                { status: 201 }
            );
        } catch (error) {
            if (error instanceof ContactMessagesDomainError) {
                log.warn('Contact message rejected', {
                    route: '/api/contact',
                    requestId,
                    code: error.code,
                    statusCode: error.statusCode,
                });

                return NextResponse.json(
                    {
                        success: false,
                        error: error.message,
                        code: error.code,
                    },
                    { status: error.statusCode }
                );
            }

            log.error('Error processing contact form', {
                route: '/api/contact',
                requestId,
                error,
            });

            return NextResponse.json(
                {
                    success: false,
                    error: 'Failed to send message',
                    code: 'service_unavailable',
                },
                { status: 503 }
            );
        }
    },
    { route: '/api/contact' }
);

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
