import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import { log } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const ALLOWED_HOSTS = new Set([
    'artmedicalcenter.com',
    'www.artmedicalcenter.com',
    'cdn.artmedicalcenter.com',
    'pub-565505291ace4bbfb86082c8367bf66c.r2.dev',
]);

const querySchema = z.object({
    src: z.string().min(1).max(2048),
});

function isAllowedRemote(url: URL): boolean {
    if (ALLOWED_HOSTS.has(url.hostname)) return true;
    if (url.hostname.endsWith('.artmedicalcenter.com')) return true;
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
        { success: false, error: message },
        { status, headers: { 'x-request-id': requestId } }
    );
}

async function loadLocalPDF(src: string): Promise<{ buffer: Buffer; size: number }> {
    const normalized = path.posix.normalize(src);
    if (normalized.includes('..')) {
        throw new Error('Invalid local source path');
    }

    const localPath = path.join(process.cwd(), 'public', normalized.replace(/^\/+/, ''));
    if (!localPath.toLowerCase().endsWith('.pdf')) {
        throw new Error('Only PDF files are allowed');
    }

    const fileStats = await stat(localPath);
    const buffer = await readFile(localPath);
    return { buffer, size: fileStats.size };
}

async function loadRemotePDF(
    src: string,
    rangeHeader?: string | null
): Promise<{ buffer: Buffer; contentLength: number; contentRange?: string; status: number }> {
    const url = new URL(src);
    if (!isAllowedRemote(url)) {
        throw new Error('Remote source host is not allowed');
    }

    if (!url.pathname.toLowerCase().endsWith('.pdf')) {
        throw new Error('Only PDF files are allowed');
    }

    const headers: Record<string, string> = {
        Accept: 'application/pdf',
    };

    if (rangeHeader) {
        headers['Range'] = rangeHeader;
    }

    const response = await fetch(url.toString(), {
        signal: AbortSignal.timeout(10_000),
        headers,
        cache: 'force-cache',
    });

    if (!response.ok && response.status !== 206) {
        throw new Error(`Source PDF unavailable (${response.status})`);
    }

    const bytes = await response.arrayBuffer();
    const contentRange = response.headers.get('content-range') ?? undefined;
    const contentLength = Number(response.headers.get('content-length') ?? bytes.byteLength);

    return {
        buffer: Buffer.from(bytes),
        contentLength,
        contentRange,
        status: response.status,
    };
}

async function GETHandler(request: NextRequest) {
    const requestId = getRequestId(request);
    const route = '/api/documents/stream';

    try {
        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `doc-stream:${clientIp}`,
            limit: 60,
            windowMs: 60_000,
        });

        if (!rateLimit.allowed) {
            return buildError('Rate limit exceeded', 429, requestId);
        }

        const parsed = querySchema.safeParse({
            src: request.nextUrl.searchParams.get('src') ?? '',
        });

        if (!parsed.success) {
            return buildError('Invalid query parameters', 400, requestId);
        }

        const { src } = parsed.data;
        const rangeHeader = request.headers.get('range');

        const responseHeaders: Record<string, string> = {
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'inline',
            'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
            'x-request-id': requestId,
            'Accept-Ranges': 'bytes',
        };

        if (src.startsWith('/')) {
            const { buffer, size } = await loadLocalPDF(src);

            if (rangeHeader) {
                const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
                if (match) {
                    const start = parseInt(match[1], 10);
                    const end = match[2] ? parseInt(match[2], 10) : size - 1;
                    const chunkSize = end - start + 1;

                    return new NextResponse(new Uint8Array(buffer.subarray(start, end + 1)), {
                        status: 206,
                        headers: {
                            ...responseHeaders,
                            'Content-Length': String(chunkSize),
                            'Content-Range': `bytes ${start}-${end}/${size}`,
                        },
                    });
                }
            }

            responseHeaders['Content-Length'] = String(size);
            return new NextResponse(new Uint8Array(buffer), {
                status: 200,
                headers: responseHeaders,
            });
        }

        const remote = await loadRemotePDF(src, rangeHeader);

        if (remote.status === 206 && remote.contentRange) {
            return new NextResponse(new Uint8Array(remote.buffer), {
                status: 206,
                headers: {
                    ...responseHeaders,
                    'Content-Length': String(remote.buffer.byteLength),
                    'Content-Range': remote.contentRange,
                },
            });
        }

        responseHeaders['Content-Length'] = String(remote.contentLength);
        return new NextResponse(new Uint8Array(remote.buffer), {
            status: 200,
            headers: responseHeaders,
        });
    } catch (err) {
        log.error('Document streaming failed', { route, requestId, error: err });
        return buildError('Failed to stream document', 500, requestId);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/documents/stream' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
