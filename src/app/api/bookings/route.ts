import { NextRequest } from 'next/server';
import { getBookingsHandler } from '@/domains/booking/api/handlers';
import { createBooking } from '@/server/controllers/booking';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    return getBookingsHandler(request);
}

export async function POST(request: NextRequest) {
    return createBooking(request);
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
