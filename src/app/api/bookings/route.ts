import { NextRequest } from 'next/server';
import { createBookingHandler, getBookingsHandler } from '@/domains/booking/api/handlers';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    return getBookingsHandler(request);
}

export async function POST(request: NextRequest) {
    return createBookingHandler(request);
}
