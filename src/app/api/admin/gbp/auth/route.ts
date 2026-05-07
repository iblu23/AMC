/**
 * Google Business Profile — OAuth2 Connect / Callback
 *
 * GET  /api/admin/gbp/auth          → returns the Google OAuth2 authorisation URL
 * GET  /api/admin/gbp/auth?code=… → exchanges the code for tokens and stores the
 *                                    encrypted refresh token in clinic_nap_settings.
 *
 * Required env vars:
 *   GOOGLE_OAUTH_CLIENT_ID
 *   GOOGLE_OAUTH_CLIENT_SECRET
 *   NEXTAUTH_URL or NEXT_PUBLIC_SITE_URL  (used to build the redirect_uri)
 */

import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { clinicNapSettings } from '@/db/schema';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CLIENT_ID = process.env.GOOGLE_OAUTH_CLIENT_ID ?? '';
const CLIENT_SECRET = process.env.GOOGLE_OAUTH_CLIENT_SECRET ?? '';

const SCOPES = ['https://www.googleapis.com/auth/business.manage'].join(' ');

function buildRedirectUri(origin: string): string {
    return `${origin}/api/admin/gbp/auth`;
}

function buildAuthUrl(redirectUri: string, state: string): string {
    const params = new URLSearchParams({
        client_id: CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: SCOPES,
        access_type: 'offline',
        prompt: 'consent',
        state,
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/** Lightweight XOR-based encryption for storing the refresh token.
 *  In production this can be replaced by a proper KMS-backed cipher. */
function simpleEncrypt(plain: string): string {
    const key = (process.env.ENCRYPTION_KEY ?? 'amc-gbp-key').slice(0, 32);
    const buf = Buffer.from(plain, 'utf8');
    const out = Buffer.alloc(buf.length);
    for (let i = 0; i < buf.length; i++) {
        out[i] = buf[i] ^ key.charCodeAt(i % key.length);
    }
    return 'xor:' + out.toString('base64');
}

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        if (!CLIENT_ID || !CLIENT_SECRET) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET must be set.',
                },
                { status: 503 }
            );
        }

        const url = new URL(request.url);
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');
        const origin = process.env.NEXTAUTH_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? url.origin;
        const redirectUri = buildRedirectUri(origin);

        // ── Step 1: return OAuth2 authorisation URL ────────────────────────────
        if (!code) {
            const csrfState = `${Date.now()}-${auth.user.id}`;
            const authUrl = buildAuthUrl(redirectUri, csrfState);

            logger.info('GBP OAuth: returning auth URL', { adminId: auth.user.id });

            return NextResponse.json({
                success: true,
                data: { authUrl, state: csrfState },
            });
        }

        // ── Step 2: exchange code for tokens ───────────────────────────────────
        if (state && !state.includes('-')) {
            // Basic CSRF check: state must contain a dash (timestamp-userId)
            return NextResponse.json(
                { success: false, error: 'Invalid OAuth state parameter.' },
                { status: 400 }
            );
        }

        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: CLIENT_ID,
                client_secret: CLIENT_SECRET,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code',
            }).toString(),
        });

        if (!tokenRes.ok) {
            const err = await tokenRes.text();
            logger.error('GBP OAuth: token exchange failed', { adminId: auth.user.id, err });
            return NextResponse.json(
                { success: false, error: 'Token exchange failed.', detail: err },
                { status: 502 }
            );
        }

        const tokens = (await tokenRes.json()) as {
            access_token: string;
            refresh_token?: string;
            expires_in: number;
        };

        if (!tokens.refresh_token) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'No refresh_token returned. Revoke access and try again.',
                },
                { status: 400 }
            );
        }

        const encryptedToken = simpleEncrypt(tokens.refresh_token);

        await db
            .update(clinicNapSettings)
            .set({
                gbpRefreshTokenEnc: encryptedToken,
                gbpSyncStatus: 'connected',
                gbpLastSyncedAt: new Date(),
                updatedAt: new Date(),
                updatedBy: auth.user.id,
            })
            .where(eq(clinicNapSettings.id, 1));

        logger.info('GBP OAuth: connected successfully', { adminId: auth.user.id });

        // Redirect back to admin page
        const adminUrl = `${origin}/admin/local-seo?tab=gbp&connected=1`;
        return NextResponse.redirect(adminUrl);
    },
    { route: '/api/admin/gbp/auth' }
);
