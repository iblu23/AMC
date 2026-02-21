import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const { searchParams } = request.nextUrl;
    const serviceId = searchParams.get('service_id');
    const staffId = searchParams.get('staff_id');
    const date = searchParams.get('date');

    if (!serviceId || !date) {
        return NextResponse.json(
            { success: false, error: 'service_id and date are required' },
            { status: 400 }
        );
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';

    const params = new URLSearchParams({ service_id: serviceId, date });
    if (staffId) params.set('staff_id', staffId);

    try {
        const res = await fetch(`${apiUrl}/bookings/available-slots?${params.toString()}`, {
            cache: 'no-store',
            headers: { 'Content-Type': 'application/json' },
        });

        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            return NextResponse.json(
                { success: false, error: (body as { error?: string }).error || `Upstream error ${res.status}` },
                { status: res.status }
            );
        }

        const body = await res.json();
        return NextResponse.json(body, {
            headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
        });
    } catch (err) {
        return NextResponse.json(
            { success: false, error: err instanceof Error ? err.message : 'Network error' },
            { status: 502 }
        );
    }
}
