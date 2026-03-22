import { NextRequest } from 'next/server';
import { getService, updateService, removeService } from '@/server/controllers/services';
import { requireServicesManage } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    return getService(request, slug);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/services/[slug]' });

async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return updateService(request, slug);
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/services/[slug]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return removeService(request, slug);
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/services/[slug]' });

export const POST = methodNotAllowed('POST');
