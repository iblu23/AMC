import { NextRequest } from 'next/server';
import { getProcedurePriceHistory } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return getProcedurePriceHistory(slugOrId);
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
