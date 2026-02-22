import { NextRequest } from 'next/server';
import { listNews, createNews } from '@/server/controllers/news';
import { methodNotAllowed } from '../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    return listNews(request);
}

export async function POST(request: NextRequest) {
    return createNews(request);
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
