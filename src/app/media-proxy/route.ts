import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { log } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const querySchema = z.object({
    src: z.string().url().max(2048),
});

const ALLOWED_HOSTS = new Set([
    'pub-565505291ace4bbfb86082c8367bf66c.r2.dev',
    'cdn.artmedicalcenter.com',
    'artmedicalcenter.com',
    'www.artmedicalcenter.com',
]);

function isAllowedRemote(url: URL): boolean {
    if (ALLOWED_HOSTS.has(url.hostname)) {
        return true;
    }

    if (url.hostname.endsWith('.artmedicalcenter.com')) {
        return true;
    }

    if (url.hostname.endsWith('.r2.dev') || url.hostname.endsWith('.r2.cloudflarestorage.com')) {
        return true;
    }

    return false;
}

function buildError(message: string, status: number, requestId: string) {
    return NextResponse.json(
        {
            success: false,
            error: message,
        },
        {
            status,
            headers: {
                'x-request-id': requestId,
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, x-request-id',
            },
        }
    );
}

export async function GET(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

    try {
        const parsed = querySchema.safeParse({
            src: request.nextUrl.searchParams.get('src') ?? '',
        });

        if (!parsed.success) {
            return buildError('Invalid src parameter', 400, requestId);
        }

        const sourceUrl = new URL(parsed.data.src);

        if (!isAllowedRemote(sourceUrl)) {
            return buildError('Source host is not allowed', 403, requestId);
        }

        const upstream = await fetch(sourceUrl.toString(), {
            signal: AbortSignal.timeout(7000),
            cache: 'force-cache',
            headers: {
                Accept: 'image/avif,image/webp,image/jpeg,image/png,*/*;q=0.8',
            },
        });

        if (!upstream.ok) {
            return buildError(`Source image unavailable (${upstream.status})`, 502, requestId);
        }

        const contentType = upstream.headers.get('content-type') ?? 'application/octet-stream';
        const body = await upstream.arrayBuffer();

        return new NextResponse(new Uint8Array(body), {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Content-Disposition': 'inline',
                'Cache-Control': 'public, max-age=31536000, immutable',
                'x-request-id': requestId,
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, x-request-id',
                Vary: 'Accept',
            },
        });
    } catch (error) {
        log.error('Media proxy failed', {
            route: '/media-proxy',
            requestId,
            error,
        });

        return buildError('Failed to load media', 500, requestId);
    }
}

export async function OPTIONS() {
    return new NextResponse(null, {
        status: 204,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, x-request-id',
        },
    });
}

export async function POST(request: NextRequest) {
    return buildError(
        `Method ${request.method} not allowed`,
        405,
        request.headers.get('x-request-id') ?? crypto.randomUUID()
    );
}

export async function PUT(request: NextRequest) {
    return buildError(
        `Method ${request.method} not allowed`,
        405,
        request.headers.get('x-request-id') ?? crypto.randomUUID()
    );
}

export async function DELETE(request: NextRequest) {
    return buildError(
        `Method ${request.method} not allowed`,
        405,
        request.headers.get('x-request-id') ?? crypto.randomUUID()
    );
}
