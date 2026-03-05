import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { auditFilterSchema, mapAuditRow } from '@/domains/medieval-travel';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function toCsvValue(value: string | number | null): string {
    if (value === null || value === undefined) return '';
    const text = String(value);
    if (text.includes(',') || text.includes('"') || text.includes('\n')) {
        return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
}

async function renderPdf(lines: string[]): Promise<Uint8Array> {
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);

    let page = pdf.addPage([842, 595]);
    let y = 560;

    for (const line of lines) {
        if (y < 40) {
            page = pdf.addPage([842, 595]);
            y = 560;
        }
        page.drawText(line.slice(0, 180), {
            x: 24,
            y,
            size: 9,
            font,
            color: rgb(0.08, 0.09, 0.1),
        });
        y -= 14;
    }

    return await pdf.save();
}

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const format = (request.nextUrl.searchParams.get('format') ?? 'csv').toLowerCase();

        const parsed = auditFilterSchema.parse({
            entityType: request.nextUrl.searchParams.get('entityType') ?? undefined,
            operation: request.nextUrl.searchParams.get('operation') ?? undefined,
            userId: request.nextUrl.searchParams.get('userId') ?? undefined,
            from: request.nextUrl.searchParams.get('from') ?? undefined,
            to: request.nextUrl.searchParams.get('to') ?? undefined,
            search: request.nextUrl.searchParams.get('search') ?? undefined,
            limit: 1000,
            offset: 0,
        });

        const where: string[] = [];
        const values: unknown[] = [];
        let placeholder = 1;

        if (parsed.entityType) {
            where.push(`entity_type = $${placeholder++}`);
            values.push(parsed.entityType);
        }

        if (parsed.operation) {
            where.push(`operation = $${placeholder++}::audit_operation`);
            values.push(parsed.operation);
        }

        if (parsed.userId) {
            where.push(`actor_admin_user_id = $${placeholder++}`);
            values.push(parsed.userId);
        }

        if (parsed.from) {
            where.push(`occurred_at >= $${placeholder++}`);
            values.push(parsed.from);
        }

        if (parsed.to) {
            where.push(`occurred_at <= $${placeholder++}`);
            values.push(parsed.to);
        }

        if (parsed.search) {
            where.push(
                `(actor_email ILIKE $${placeholder} OR actor_role ILIKE $${placeholder} OR ip_address ILIKE $${placeholder})`
            );
            values.push(`%${parsed.search}%`);
            placeholder += 1;
        }

        const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

        const rows = await query<Record<string, unknown>>(
            `SELECT * FROM medieval_travel_audit_log ${whereClause} ORDER BY occurred_at DESC, id DESC LIMIT 1000`,
            values
        );

        const events = rows.rows.map((row) => mapAuditRow(row));
        const lines = [
            'id,occurredAt,entityType,entityId,operation,actorAdminUserId,actorEmail,actorRole,ipAddress,diffCount',
            ...events.map((event) =>
                [
                    event.id,
                    event.occurredAt,
                    event.entityType,
                    event.entityId,
                    event.operation,
                    event.actorAdminUserId,
                    event.actorEmail,
                    event.actorRole,
                    event.ipAddress,
                    event.stateDiff.length,
                ]
                    .map((value) => toCsvValue(value as string | number | null))
                    .join(',')
            ),
        ];

        if (format === 'pdf') {
            const pdfBytes = await renderPdf(lines);
            return new NextResponse(Buffer.from(pdfBytes), {
                status: 200,
                headers: {
                    'Content-Type': 'application/pdf',
                    'Content-Disposition': 'attachment; filename="medieval-travel-audit.pdf"',
                },
            });
        }

        return new NextResponse(lines.join('\n'), {
            status: 200,
            headers: {
                'Content-Type': 'text/csv; charset=utf-8',
                'Content-Disposition': 'attachment; filename="medieval-travel-audit.csv"',
            },
        });
    },
    { route: '/api/medieval-travel/audit/export' }
);
