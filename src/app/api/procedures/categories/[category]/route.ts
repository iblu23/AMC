import { NextRequest } from 'next/server';
import { removeProcedureCategory } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ category: string }> }
) {
    const { category } = await params;
    return removeProcedureCategory(request, category);
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
