import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import {
    fetchGoogleMapsStaticRouteImage,
    isGoogleMapsConfigured,
} from '@/server/integrations/google-maps/client';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE } from '@/server/utils/safeError';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const querySchema = z.object({
    origin: z.string().trim().min(2).max(200),
    destination: z.string().trim().min(2).max(200),
    polyline: z.string().trim().max(10_000).optional(),
});

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

        if (!isGoogleMapsConfigured()) {
            return NextResponse.json(
                { success: false, error: PUBLIC_SERVICE_UNAVAILABLE_MESSAGE },
                { status: 503, headers: { 'x-request-id': requestId } }
            );
        }

        const parsed = querySchema.safeParse({
            origin: request.nextUrl.searchParams.get('origin') ?? '',
            destination: request.nextUrl.searchParams.get('destination') ?? '',
            polyline: request.nextUrl.searchParams.get('polyline') ?? undefined,
        });

        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: 'Invalid static route query' },
                { status: 400, headers: { 'x-request-id': requestId } }
            );
        }

        const image = await fetchGoogleMapsStaticRouteImage(
            parsed.data.origin,
            parsed.data.destination,
            parsed.data.polyline,
            requestId
        );

        return new NextResponse(new Uint8Array(image.bytes), {
            status: 200,
            headers: {
                'Content-Type': image.contentType,
                'Cache-Control': 'public, max-age=3600',
                'x-request-id': requestId,
            },
        });
    },
    { route: '/api/medical-travel/maps/static-route' }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
