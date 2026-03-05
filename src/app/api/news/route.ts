import { NextRequest } from 'next/server';
import { listNews, createNews } from '@/server/controllers/news';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { requireNewsManage } from './auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    return listNews(request);
}

export async function POST(request: NextRequest) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;
    return createNews(request);
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
