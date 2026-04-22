import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { error, success } from '@/db/drizzle';
import { generateAltText } from '@/lib/contentSeoAi.server';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/image-alts/suggest';

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try { body = await request.json(); } catch { return error('Invalid JSON body', 400); }

    const { imageUrl, context } = body as { imageUrl?: string; context?: string };
    if (!imageUrl || typeof imageUrl !== 'string') {
        return error('imageUrl is required', 400);
    }

    try {
        const result = await generateAltText(imageUrl, context ?? '');
        return success(result);
    } catch (e) {
        log.error('Alt text suggestion failed', { route: ROUTE, error: e });
        return error('AI suggestion failed — check GEMINI_API_KEY or HF_TOKEN', 502);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
