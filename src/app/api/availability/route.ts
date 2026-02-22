import { NextRequest, NextResponse } from 'next/server';
import { log } from '../../../../lib/logger';
import { withErrorHandling } from '../../../../lib/withErrorHandling';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const { searchParams } = request.nextUrl;
        const serviceId = searchParams.get('service_id');
        const staffId = searchParams.get('staff_id');
        const date = searchParams.get('date');
        const requestId = request.headers.get('x-request-id') ?? 'unknown';

        if (!serviceId || !date) {
            return NextResponse.json(
                { success: false, error: 'service_id and date are required' },
                { status: 400 }
            );
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';

        const params = new URLSearchParams({ service_id: serviceId, date });
        if (staffId) params.set('staff_id', staffId);

        const res = await fetch(`${apiUrl}/bookings/available-slots?${params.toString()}`, {
            cache: 'no-store',
            headers: { 'Content-Type': 'application/json' },
        });

        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            const errorMessage =
                (body as { error?: string }).error || `Upstream error ${res.status}`;

            log.warn('Availability upstream non-200 response', {
                route: '/api/availability',
                requestId,
                status: res.status,
                upstreamError: errorMessage,
            });

            return NextResponse.json(
                {
                    success: false,
                    error: errorMessage,
                },
                {
                    status: res.status,
                }
            );
        }

        const body = await res.json();
        return NextResponse.json(body, {
            headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
        });
    },
    { route: '/api/availability' }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
