import { NextRequest } from 'next/server';
import { getService, updateService, removeService } from '@/server/controllers/services';
import { requireServicesManage } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    return getService(request, slug);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return updateService(request, slug);
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return removeService(request, slug);
}

export const POST = methodNotAllowed('POST');
