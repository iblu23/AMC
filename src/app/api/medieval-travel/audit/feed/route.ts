import { NextRequest } from 'next/server';
import { query } from '@/db/drizzle';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { mapAuditRow } from '@/domains/medieval-travel';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const cursor = Number(request.nextUrl.searchParams.get('cursor') ?? '0');
    let lastId = Number.isInteger(cursor) && cursor > 0 ? cursor : 0;

    const stream = new ReadableStream({
        async start(controller) {
            const encoder = new TextEncoder();

            const send = (event: string, data: unknown) => {
                controller.enqueue(encoder.encode(`event: ${event}\n`));
                controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
            };

            send('connected', { ok: true, cursor: lastId });

            const timer = setInterval(async () => {
                try {
                    const latest = await query<Record<string, unknown>>(
                        `SELECT * FROM medieval_travel_audit_log WHERE id > $1 ORDER BY id ASC LIMIT 100`,
                        [lastId]
                    );

                    if (latest.rows.length > 0) {
                        const mapped = latest.rows.map((row) => mapAuditRow(row));
                        lastId = mapped[mapped.length - 1]?.id ?? lastId;
                        send('audit', { cursor: lastId, events: mapped });
                    } else {
                        send('heartbeat', { cursor: lastId, at: new Date().toISOString() });
                    }
                } catch (error) {
                    send('error', {
                        message: error instanceof Error ? error.message : 'stream_error',
                    });
                }
            }, 3000);

            request.signal.addEventListener('abort', () => {
                clearInterval(timer);
                controller.close();
            });
        },
    });

    return new Response(stream, {
        status: 200,
        headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
        },
    });
}
