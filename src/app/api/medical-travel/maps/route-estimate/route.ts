import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import {
    fetchGoogleMapsRouteEstimate,
    isGoogleMapsConfigured,
    type MobilityProfile,
} from '@/server/integrations/google-maps/client';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE } from '@/server/utils/safeError';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const querySchema = z.object({
    origin: z.string().trim().min(2).max(200),
    destination: z.string().trim().min(2).max(200),
    mobility: z
        .enum(['standard', 'limited-mobility', 'wheelchair-required', 'medical-assisted'])
        .default('standard'),
});

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `medical-travel:route-estimate:${clientIp}`,
            limit: 60,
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

        if (!isGoogleMapsConfigured()) {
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

        const parsed = querySchema.safeParse({
            origin: request.nextUrl.searchParams.get('origin') ?? '',
            destination: request.nextUrl.searchParams.get('destination') ?? '',
            mobility: request.nextUrl.searchParams.get('mobility') ?? 'standard',
        });

        if (!parsed.success) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid route estimate query',
                },
                {
                    status: 400,
                    headers: { 'x-request-id': requestId },
                }
            );
        }

        const estimate = await fetchGoogleMapsRouteEstimate(
            parsed.data.origin,
            parsed.data.destination,
            parsed.data.mobility as MobilityProfile,
            requestId
        );

        return NextResponse.json(
            {
                success: true,
                data: estimate,
            },
            {
                status: 200,
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store, no-cache, must-revalidate',
                },
            }
        );
    },
    { route: '/api/medical-travel/maps/route-estimate' }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
