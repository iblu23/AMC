import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '../../../../../lib/withErrorHandling';
import { log } from '../../../../../lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface CspReportRecord {
    'violated-directive'?: string;
    'effective-directive'?: string;
    'blocked-uri'?: string;
    'document-uri'?: string;
    'original-policy'?: string;
    disposition?: string;
    status?: number;
    [key: string]: unknown;
}

function normalizeCspReports(body: unknown): CspReportRecord[] {
    if (!body || typeof body !== 'object') {
        return [];
    }

    const typedBody = body as Record<string, unknown>;

    if (Array.isArray(body)) {
        return body
            .filter((entry): entry is Record<string, unknown> =>
                Boolean(entry && typeof entry === 'object')
            )
            .map((entry) =>
                entry.body && typeof entry.body === 'object'
                    ? (entry.body as CspReportRecord)
                    : (entry as CspReportRecord)
            );
    }

    const report = typedBody['csp-report'];
    if (report && typeof report === 'object') {
        return [report as CspReportRecord];
    }

    return [typedBody as CspReportRecord];
}

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

        let payload: unknown = null;
        try {
            payload = await request.json();
        } catch {
            return new NextResponse(null, {
                status: 204,
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            });
        }

        const reports = normalizeCspReports(payload);

        for (const report of reports) {
            log.warn('CSP violation report received', {
                route: '/api/security/csp-report',
                requestId,
                violatedDirective: report['violated-directive'],
                effectiveDirective: report['effective-directive'],
                blockedUri: report['blocked-uri'],
                documentUri: report['document-uri'],
                disposition: report.disposition,
                status: report.status,
                userAgent: request.headers.get('user-agent') ?? 'unknown',
            });
        }

        return new NextResponse(null, {
            status: 204,
            headers: {
                'x-request-id': requestId,
                'Cache-Control': 'no-store',
            },
        });
    },
    { route: '/api/security/csp-report' }
);

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const PATCH = methodNotAllowed('PATCH');
export const DELETE = methodNotAllowed('DELETE');
