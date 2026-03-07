import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandling } from '../../../../../lib/withErrorHandling';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import {
    getAmadeusConfigurationStatus,
    searchAmadeusFlightOffers,
} from '@/server/integrations/amadeus/sandboxClient';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const querySchema = z.object({
    originLocationCode: z.string().trim().length(3).toUpperCase(),
    destinationLocationCode: z.string().trim().length(3).toUpperCase(),
    departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    returnDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
    adults: z.coerce.number().int().min(1).max(9).default(1),
    travelClass: z.enum(['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST']).optional(),
    nonStop: z
        .union([z.literal('true'), z.literal('false')])
        .optional()
        .transform((v) => (v === undefined ? undefined : v === 'true')),
    max: z.coerce.number().int().min(1).max(20).default(5),
});

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `medical-travel:flight-offers:${clientIp}`,
            limit: 30,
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

        const amadeusConfiguration = getAmadeusConfigurationStatus();

        if (!amadeusConfiguration.configured) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Amadeus sandbox is not configured. Set the required server environment variables and restart the app.',
                    missingEnvironmentVariables: amadeusConfiguration.missingEnvironmentVariables,
                },
                {
                    status: 503,
                    headers: {
                        'x-request-id': requestId,
                    },
                }
            );
        }

        const parsed = querySchema.safeParse({
            originLocationCode: request.nextUrl.searchParams.get('originLocationCode') ?? '',
            destinationLocationCode:
                request.nextUrl.searchParams.get('destinationLocationCode') ?? '',
            departureDate: request.nextUrl.searchParams.get('departureDate') ?? '',
            returnDate: request.nextUrl.searchParams.get('returnDate') ?? undefined,
            adults: request.nextUrl.searchParams.get('adults') ?? undefined,
            travelClass: request.nextUrl.searchParams.get('travelClass') ?? undefined,
            nonStop: request.nextUrl.searchParams.get('nonStop') ?? undefined,
            max: request.nextUrl.searchParams.get('max') ?? undefined,
        });

        if (!parsed.success) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid flight search query',
                },
                {
                    status: 400,
                    headers: {
                        'x-request-id': requestId,
                    },
                }
            );
        }

        try {
            const offers = await searchAmadeusFlightOffers({
                ...parsed.data,
                requestId,
            });

            return NextResponse.json(
                {
                    success: true,
                    data: offers,
                },
                {
                    status: 200,
                    headers: {
                        'x-request-id': requestId,
                        'Cache-Control': 'no-store, no-cache, must-revalidate',
                    },
                }
            );
        } catch (error) {
            log.error('Medical travel flight offers failed', {
                route: '/api/medical-travel/flight-offers',
                requestId,
                error,
            });

            return NextResponse.json(
                {
                    success: false,
                    error: 'Unable to fetch flight offers right now',
                },
                {
                    status: 502,
                    headers: {
                        'x-request-id': requestId,
                    },
                }
            );
        }
    },
    { route: '/api/medical-travel/flight-offers' }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
