import { NextRequest } from 'next/server';
import { listPricingDoctors } from '@/server/controllers/procedureDoctorPrices';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(_request: NextRequest) {
    return listPricingDoctors();
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/doctors' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
