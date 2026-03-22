import { NextRequest } from 'next/server';
import { query } from '@/db/drizzle';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { mapAuditRow } from '@/domains/medieval-travel';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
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
                        'SELECT * FROM medical_travel_audit_log WHERE id > $1 ORDER BY id ASC LIMIT 100',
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
                        message: error instanceof Error ? error.message : 'Unknown stream error',
                    });
                }
            }, 5000);

            controller.enqueue(encoder.encode('event: open\n\n'));

            return () => clearInterval(timer);
        },
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
        },
    });
}

export const GET = withErrorHandling(GETHandler, { route: '/api/medieval-travel/audit/feed' });
