import { NextRequest } from 'next/server';
import {
    getPriceListRealtimeSnapshot,
    serializePriceListRealtimeEvent,
} from '@/lib/cache/priceListRealtime';
import { log } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function toSseChunk(event: string, data: string, id?: string): string {
    const idLine = id ? `id: ${id}\n` : '';
    return `${idLine}event: ${event}\ndata: ${data}\n\n`;
}

const globalForSseState = globalThis as unknown as {
    __priceListSseConnections?: { active: number };
};

function getSseState(): { active: number } {
    if (!globalForSseState.__priceListSseConnections) {
        globalForSseState.__priceListSseConnections = { active: 0 };
    }
    return globalForSseState.__priceListSseConnections;
}

export async function GET(request: NextRequest) {
    const encoder = new TextEncoder();
    const url = new URL(request.url);
    const lastEventId = request.headers.get('last-event-id') ?? url.searchParams.get('lastEventId');
    const isProbeMode = url.searchParams.get('probe') === '1';
    const state = getSseState();
    state.active += 1;
    const startedAt = Date.now();
    const resumed = lastEventId != null;
    log.info('price-list.sse.connected', {
        route: '/api/procedures/price-list/updates',
        activeConnections: state.active,
        resumed,
    });

    const stream = new ReadableStream<Uint8Array>({
        start(controller) {
            let lastRevision = Number.isFinite(Number(lastEventId)) ? Number(lastEventId) : -1;

            // Tell browser EventSource clients to back off reconnect cadence a bit.
            // This reduces reconnect storms while keeping recovery below 5s.
            controller.enqueue(encoder.encode('retry: 3000\n\n'));

            const send = (event: string, payload: string, id?: string) => {
                controller.enqueue(encoder.encode(toSseChunk(event, payload, id)));
            };

            const initial = getPriceListRealtimeSnapshot();
            send('connected', serializePriceListRealtimeEvent(initial), String(initial.revision));
            lastRevision = Math.max(lastRevision, initial.revision);

            if (isProbeMode) {
                // Load/CI probe mode: emulate SSE subscription handshake without
                // keeping a long-lived socket open, so test traffic stays production-safe.
                send('probe-complete', JSON.stringify({ ts: Date.now(), revision: lastRevision }));
                state.active = Math.max(0, state.active - 1);
                log.info('price-list.sse.probe-complete', {
                    route: '/api/procedures/price-list/updates',
                    activeConnections: state.active,
                    connectedMs: Date.now() - startedAt,
                });
                controller.close();
                return;
            }

            const changeInterval = setInterval(() => {
                const snapshot = getPriceListRealtimeSnapshot();
                if (snapshot.revision > lastRevision) {
                    lastRevision = snapshot.revision;
                    send(
                        'price-list-updated',
                        serializePriceListRealtimeEvent(snapshot),
                        String(snapshot.revision)
                    );
                }
            }, 2000);

            const heartbeatInterval = setInterval(() => {
                send('heartbeat', JSON.stringify({ ts: Date.now() }));
            }, 15000);

            request.signal.addEventListener('abort', () => {
                clearInterval(changeInterval);
                clearInterval(heartbeatInterval);
                state.active = Math.max(0, state.active - 1);
                log.info('price-list.sse.disconnected', {
                    route: '/api/procedures/price-list/updates',
                    activeConnections: state.active,
                    connectedMs: Date.now() - startedAt,
                });
                try {
                    controller.close();
                } catch {
                    // noop
                }
            });
        },
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
            'X-Accel-Buffering': 'no',
        },
    });
}
