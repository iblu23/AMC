import { NextRequest } from 'next/server';
import {
    getPriceListRealtimeSnapshot,
    serializePriceListRealtimeEvent,
} from '@/lib/cache/priceListRealtime';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function toSseChunk(event: string, data: string, id?: string): string {
    const idLine = id ? `id: ${id}\n` : '';
    return `${idLine}event: ${event}\ndata: ${data}\n\n`;
}

export async function GET(request: NextRequest) {
    const encoder = new TextEncoder();
    const url = new URL(request.url);
    const lastEventId = request.headers.get('last-event-id') ?? url.searchParams.get('lastEventId');

    const stream = new ReadableStream<Uint8Array>({
        start(controller) {
            let lastRevision = Number.isFinite(Number(lastEventId)) ? Number(lastEventId) : -1;

            const send = (event: string, payload: string, id?: string) => {
                controller.enqueue(encoder.encode(toSseChunk(event, payload, id)));
            };

            const initial = getPriceListRealtimeSnapshot();
            send('connected', serializePriceListRealtimeEvent(initial), String(initial.revision));
            lastRevision = Math.max(lastRevision, initial.revision);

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
