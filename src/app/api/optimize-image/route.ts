import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { log } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const maxDuration = 30;

const ALLOWED_HOSTS = new Set([
    'artmedicalcenter.com',
    'www.artmedicalcenter.com',
    'cdn.artmedicalcenter.com',
    'pub-565505291ace4bbfb86082c8367bf66c.r2.dev',
]);

const querySchema = z.object({
    src: z.string().min(1).max(2048),
    width: z.coerce.number().int().min(16).max(3840).default(1280),
    height: z.coerce.number().int().min(16).max(3840).optional(),
    quality: z.coerce.number().int().min(30).max(95).default(75),
    format: z.enum(['webp', 'avif', 'jpeg']).default('webp'),
    fit: z.enum(['inside', 'cover']).default('inside'),
    position: z.enum(['center', 'attention', 'entropy']).default('center'),
});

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

function getRequestId(request: NextRequest): string {
    return request.headers.get('x-request-id') ?? crypto.randomUUID();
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
            },
        }
    );
}

async function loadImageSource(src: string): Promise<Buffer> {
    if (src.startsWith('/')) {
        const normalized = path.posix.normalize(src);
        if (normalized.includes('..')) {
            throw new Error('Invalid local source path');
        }

        const localPath = path.join(process.cwd(), 'public', normalized.replace(/^\/+/, ''));
        return await readFile(localPath);
    }

    const url = new URL(src);
    if (!isAllowedRemote(url)) {
        throw new Error('Remote source host is not allowed');
    }

    const response = await fetch(url.toString(), {
        signal: AbortSignal.timeout(4500),
        headers: {
            Accept: 'image/avif,image/webp,image/jpeg,image/png,*/*;q=0.8',
        },
        cache: 'force-cache',
    });

    if (!response.ok) {
        throw new Error(`Source image unavailable (${response.status})`);
    }

    const bytes = await response.arrayBuffer();
    return Buffer.from(bytes);
}

async function GETHandler(request: NextRequest) {
    const requestId = getRequestId(request);
    const route = '/api/optimize-image';
    const clientIp = getClientIp(request);

    const rateLimit = checkRateLimit({
        key: `optimize-image:${clientIp}`,
        limit: 300,
        windowMs: 60_000,
    });

    if (!rateLimit.allowed) {
        return buildError('Rate limit exceeded', 429, requestId);
    }

    try {
        const parsed = querySchema.safeParse({
            src: request.nextUrl.searchParams.get('src') ?? '',
            width: request.nextUrl.searchParams.get('width') ?? undefined,
            height: request.nextUrl.searchParams.get('height') ?? undefined,
            quality: request.nextUrl.searchParams.get('quality') ?? undefined,
            format: request.nextUrl.searchParams.get('format') ?? undefined,
            fit: request.nextUrl.searchParams.get('fit') ?? undefined,
            position: request.nextUrl.searchParams.get('position') ?? undefined,
        });

        if (!parsed.success) {
            return buildError('Invalid query parameters', 400, requestId);
        }

        const { src, width, height, quality, format, fit, position } = parsed.data;
        const sourceBuffer = await loadImageSource(src);

        const resizeOptions: sharp.ResizeOptions = {
            width,
            fit,
            withoutEnlargement: true,
            position:
                position === 'attention'
                    ? sharp.strategy.attention
                    : position === 'entropy'
                      ? sharp.strategy.entropy
                      : 'center',
        };

        if (height) {
            resizeOptions.height = height;
        }

        const transformer = sharp(sourceBuffer, {
            limitInputPixels: 20_000_000,
            sequentialRead: true,
        })
            .rotate()
            .resize(resizeOptions);

        let optimizedBuffer: Buffer;
        let contentType = 'image/webp';

        if (format === 'avif') {
            optimizedBuffer = await transformer.avif({ quality, effort: 2 }).toBuffer();
            contentType = 'image/avif';
        } else if (format === 'jpeg') {
            optimizedBuffer = await transformer.jpeg({ quality, mozjpeg: true }).toBuffer();
            contentType = 'image/jpeg';
        } else {
            optimizedBuffer = await transformer.webp({ quality }).toBuffer();
            contentType = 'image/webp';
        }

        return new NextResponse(new Uint8Array(optimizedBuffer), {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Content-Disposition': 'inline',
                // s-maxage enables Vercel CDN edge caching per unique URL.
                // Without it the CDN passes every request to the Lambda,
                // causing rate-limit exhaustion on gallery/hero page loads.
                'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
                'x-request-id': requestId,
                Vary: 'Accept',
            },
        });
    } catch (error) {
        log.error('Image optimization failed', {
            route,
            requestId,
            error,
        });

        return buildError('Failed to optimize image', 500, requestId);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/optimize-image' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');

const OPTIONSHandler = async (_request: NextRequest) => {
    return new NextResponse(null, {
        status: 204,
    });
};

export const OPTIONS = withErrorHandling(OPTIONSHandler, { route: '/api/optimize-image' });
