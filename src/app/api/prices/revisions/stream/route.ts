import { type NextRequest, NextResponse } from 'next/server';
import { getPriceListRealtimeSnapshot } from '@/lib/cache/priceListRealtime';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HEARTBEAT_INTERVAL_MS = 25_000;
const CLIENT_TIMEOUT_MS = 5 * 60 * 1000;

async function GETHandler(request: NextRequest): Promise<Response> {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const clientIp = request.headers.get('x-forwarded-for') ?? 'unknown';

    log.info('fx_sse:client_connected', { requestId, clientIp });

    const encoder = new TextEncoder();
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let timeoutTimer: ReturnType<typeof setTimeout> | null = null;
    let isClosed = false;

    const stream = new ReadableStream({
        start(controller) {
            function enqueue(data: string): void {
                if (isClosed) return;
                try {
                    controller.enqueue(encoder.encode(data));
                } catch {
                    isClosed = true;
                }
            }

            function close(): void {
                if (isClosed) return;
                isClosed = true;
                clearInterval(heartbeatTimer!);
                clearTimeout(timeoutTimer!);
                try { controller.close(); } catch { /* already closed */ }
                log.info('fx_sse:client_disconnected', { requestId });
            }

            // Send the current snapshot immediately on connect.
            const initial = getPriceListRealtimeSnapshot();
            let lastSentRevision = initial.revision;
            enqueue(`data: ${JSON.stringify(initial)}\n\n`);

            // On each heartbeat, push a data event if the revision has advanced.
            // Clients receive updates within one heartbeat interval after an FX refresh.
            heartbeatTimer = setInterval(() => {
                const current = getPriceListRealtimeSnapshot();
                if (current.revision !== lastSentRevision) {
                    lastSentRevision = current.revision;
                    enqueue(`data: ${JSON.stringify(current)}\n\n`);
                    log.debug('fx_sse:revision_pushed', { requestId, revision: current.revision });
                } else {
                    enqueue(`: heartbeat\n\n`);
                }
            }, HEARTBEAT_INTERVAL_MS);

            // Hard cap — prevents zombie connections if client disappears.
            timeoutTimer = setTimeout(close, CLIENT_TIMEOUT_MS);

            request.signal.addEventListener('abort', close, { once: true });
        },
    });

    return new Response(stream, {
        status: 200,
        headers: {
            'content-type': 'text/event-stream; charset=utf-8',
            'cache-control': 'no-store',
            'x-accel-buffering': 'no',
            'connection': 'keep-alive',
            'x-request-id': requestId,
        },
    });
}

export const GET = withErrorHandling(GETHandler, { route: '/api/prices/revisions/stream' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
