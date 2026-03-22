import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ConsentPayload = {
    consentId?: string;
    preferences?: Record<string, boolean>;
    region?: string;
    consentVersion?: string;
    action?: string;
};

const VALID_ACTIONS = ['accept_all', 'reject_all', 'custom', 'withdraw'] as const;

function isValidAction(val: unknown): val is (typeof VALID_ACTIONS)[number] {
    return typeof val === 'string' && VALID_ACTIONS.includes(val as (typeof VALID_ACTIONS)[number]);
}

function sanitize(val: unknown, maxLen: number): string | null {
    if (typeof val !== 'string') return null;
    return val.slice(0, maxLen).replace(/[^\x20-\x7E]/g, '');
}

async function POSTHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

    try {
        const body = (await request.json()) as ConsentPayload;

        const consentId = sanitize(body.consentId, 64);
        const consentVersion = sanitize(body.consentVersion, 16);
        const action = body.action;
        const region = sanitize(body.region, 16) ?? 'unknown';
        const preferences = body.preferences;

        if (!consentId || !consentVersion || !isValidAction(action) || !preferences) {
            return NextResponse.json(
                { success: false, error: 'Invalid consent payload' },
                { status: 400 }
            );
        }

        const ipCountry =
            request.headers.get('x-geo-country') ??
            request.headers.get('x-vercel-ip-country') ??
            null;

        const userAgent = request.headers.get('user-agent')?.slice(0, 512) ?? null;

        const visitorId = sanitize(request.cookies.get('amc:visitor:id')?.value ?? null, 64);

        await query(
            `INSERT INTO cookie_consent_log
                (consent_id, visitor_id, preferences, region, ip_country, user_agent, consent_version, action)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8::consent_action)`,
            [
                consentId,
                visitorId,
                JSON.stringify(preferences),
                region,
                ipCountry,
                userAgent,
                consentVersion,
                action,
            ]
        );

        log.info('Consent logged', {
            requestId,
            consentId,
            action,
            region,
            ipCountry,
        });

        return NextResponse.json({ success: true });
    } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        log.error('Consent log DB error', { requestId, error: msg });

        return NextResponse.json(
            { success: false, error: 'Failed to log consent' },
            { status: 500 }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/consent' });

async function GETHandler() {
    return NextResponse.json({ success: false, error: 'Method not allowed' }, { status: 405 });
}

export const GET = withErrorHandling(GETHandler, { route: '/api/consent' });
