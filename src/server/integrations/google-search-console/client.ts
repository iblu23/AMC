import { createSign } from 'node:crypto';

import { log } from '@/lib/logger';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GSC_BASE = 'https://searchconsole.googleapis.com';
const GA4_BASE = 'https://analyticsdata.googleapis.com';
const GSC_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const GA4_SCOPE = 'https://www.googleapis.com/auth/analytics.readonly';

// ─── Types ─────────────────────────────────────────────────────────────────

interface ServiceAccountKey {
    client_email: string;
    private_key: string;
}

interface AccessTokenPayload {
    access_token: string;
    expires_in: number;
}

export interface GscSearchRow {
    pageKey: string;
    url: string;
    impressions: number;
    clicks: number;
    ctr: number;
    avgPosition: number;
}

export interface GscSearchPerformanceResult {
    rows: GscSearchRow[];
    dateRange: { startDate: string; endDate: string };
    siteUrl: string;
}

export interface Ga4PageRow {
    pageKey: string;
    path: string;
    sessions: number;
    bounceRate: number;
}

export interface Ga4PageMetricsResult {
    rows: Ga4PageRow[];
    propertyId: string;
}

// ─── In-memory token cache (50 min — tokens last 60 min) ──────────────────

interface TokenEntry {
    accessToken: string;
    expiresAt: number;
}

const globalForToken = globalThis as unknown as { _gscTokenEntry?: TokenEntry };

function getCachedToken(): string | null {
    const e = globalForToken._gscTokenEntry;
    if (!e || e.expiresAt <= Date.now() + 120_000) return null;
    return e.accessToken;
}

function cacheToken(token: string, expiresIn: number): void {
    globalForToken._gscTokenEntry = { accessToken: token, expiresAt: Date.now() + expiresIn * 1000 - 120_000 };
}

// ─── Data cache (2 h) ─────────────────────────────────────────────────────

const DATA_TTL = 2 * 60 * 60 * 1000;

interface DataEntry<T> {
    data: T;
    expiresAt: number;
}

const globalForData = globalThis as unknown as { _gscDataMap?: Map<string, DataEntry<unknown>> };

function dataCache(): Map<string, DataEntry<unknown>> {
    globalForData._gscDataMap ??= new Map();
    return globalForData._gscDataMap;
}

function getFromCache<T>(key: string): T | null {
    const e = dataCache().get(key) as DataEntry<T> | undefined;
    if (!e || e.expiresAt <= Date.now()) {
        dataCache().delete(key);
        return null;
    }
    return e.data;
}

function putInCache<T>(key: string, data: T): void {
    dataCache().set(key, { data, expiresAt: Date.now() + DATA_TTL });
}

// ─── Config helpers ────────────────────────────────────────────────────────

function loadKey(): ServiceAccountKey | null {
    const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_JSON?.trim();
    if (!raw) return null;
    try {
        return JSON.parse(Buffer.from(raw, 'base64').toString('utf-8')) as ServiceAccountKey;
    } catch {
        log.warn('GSC: failed to parse GOOGLE_SERVICE_ACCOUNT_KEY_JSON', {
            route: 'server/integrations/google-search-console/client',
        });
        return null;
    }
}

export function isGscConfigured(): boolean {
    return Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_KEY_JSON?.trim() && process.env.GSC_SITE_URL?.trim());
}

export function isGa4Configured(): boolean {
    return Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_KEY_JSON?.trim() && process.env.GA4_PROPERTY_ID?.trim());
}

// ─── JWT / OAuth2 ─────────────────────────────────────────────────────────

function buildServiceAccountJwt(key: ServiceAccountKey, scopes: string[]): string {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claims = Buffer.from(
        JSON.stringify({ iss: key.client_email, scope: scopes.join(' '), aud: TOKEN_URL, iat: now, exp: now + 3600 })
    ).toString('base64url');
    const input = `${header}.${claims}`;
    const signer = createSign('RSA-SHA256');
    signer.update(input, 'utf8');
    return `${input}.${signer.sign(key.private_key, 'base64url')}`;
}

async function getAccessToken(key: ServiceAccountKey, scopes: string[]): Promise<string> {
    const cached = getCachedToken();
    if (cached) return cached;

    const jwt = buildServiceAccountJwt(key, scopes);
    const res = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
        signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
        const body = await res.text().catch(() => '');
        log.warn('GSC: token exchange failed', {
            route: 'server/integrations/google-search-console/client',
            status: res.status,
            body: body.slice(0, 400),
        });
        throw new Error(`Service account token exchange failed: HTTP ${res.status}`);
    }

    const payload = (await res.json()) as AccessTokenPayload;
    cacheToken(payload.access_token, payload.expires_in);
    return payload.access_token;
}

// ─── URL → page key mapping ────────────────────────────────────────────────

const LOCALE_PREFIXES = ['/pl', '/en', '/de'];

const PATH_TO_KEY: Record<string, string> = {
    '': 'home',
    '/': 'home',
    '/zabiegi': 'zabiegi',
    '/aktualnosci': 'aktualnosci',
    '/dla-pacjentow': 'dla-pacjentow',
    '/zespol': 'zespol',
    '/galeria': 'galeria',
    '/kontakt': 'kontakt',
    '/nasze-centrum': 'nasze-centrum',
    '/konsultacja': 'konsultacja',
    '/cennik': 'cennik',
    '/rezerwacja': 'booking',
    '/booking': 'booking',
    '/medical-travel': 'medical-travel',
    '/international-plastic-surgery-poland': 'international-plastic-surgery-poland',
    '/plastic-surgery-germany-patients': 'plastic-surgery-germany-patients',
    '/plastic-surgery-uk-patients': 'plastic-surgery-uk-patients',
    '/plastic-surgery-usa-patients': 'plastic-surgery-usa-patients',
    '/polityka-prywatnosci': 'polityka-prywatnosci',
    '/regulamin': 'regulamin',
    '/polityka-cookies': 'polityka-cookies',
};

export function urlToPageKey(url: string): string | null {
    try {
        const u = new URL(url);
        let path = u.pathname;
        if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
        for (const prefix of LOCALE_PREFIXES) {
            if (path === prefix) { path = '/'; break; }
            if (path.startsWith(`${prefix}/`)) { path = path.slice(prefix.length); break; }
        }
        return PATH_TO_KEY[path] ?? null;
    } catch {
        return null;
    }
}

// ─── GSC searchAnalytics ──────────────────────────────────────────────────

interface GscApiRow {
    keys: string[];
    impressions: number;
    clicks: number;
    ctr: number;
    position: number;
}

interface GscApiResponse {
    rows?: GscApiRow[];
}

export async function queryGscSearchPerformance(requestId?: string): Promise<GscSearchPerformanceResult | null> {
    if (!isGscConfigured()) return null;

    const cacheKey = 'gsc:perf';
    const cached = getFromCache<GscSearchPerformanceResult>(cacheKey);
    if (cached) return cached;

    const key = loadKey();
    if (!key) return null;

    const siteUrl = process.env.GSC_SITE_URL!.trim();

    try {
        const token = await getAccessToken(key, [GSC_SCOPE]);

        const end = new Date();
        const start = new Date(end);
        start.setDate(start.getDate() - 28);
        const startDate = start.toISOString().slice(0, 10);
        const endDate = end.toISOString().slice(0, 10);

        const res = await fetch(
            `${GSC_BASE}/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
            {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ startDate, endDate, dimensions: ['page'], rowLimit: 1000, dataState: 'final' }),
                signal: AbortSignal.timeout(20_000),
            }
        );

        if (!res.ok) {
            const body = await res.text().catch(() => '');
            log.warn('GSC: searchAnalytics query failed', {
                route: 'server/integrations/google-search-console/client',
                requestId,
                status: res.status,
                body: body.slice(0, 400),
            });
            return null;
        }

        const data = (await res.json()) as GscApiResponse;
        const byKey = new Map<string, GscSearchRow>();

        for (const row of data.rows ?? []) {
            const url = row.keys[0];
            if (!url) continue;
            const pageKey = urlToPageKey(url);
            if (!pageKey) continue;

            const prev = byKey.get(pageKey);
            if (prev) {
                const totalImpressions = prev.impressions + row.impressions;
                const totalClicks = prev.clicks + row.clicks;
                byKey.set(pageKey, {
                    pageKey,
                    url: prev.url,
                    impressions: totalImpressions,
                    clicks: totalClicks,
                    ctr: totalImpressions > 0 ? totalClicks / totalImpressions : 0,
                    avgPosition:
                        (prev.avgPosition * prev.impressions + row.position * row.impressions) /
                        Math.max(1, totalImpressions),
                });
            } else {
                byKey.set(pageKey, {
                    pageKey,
                    url,
                    impressions: row.impressions,
                    clicks: row.clicks,
                    ctr: row.ctr,
                    avgPosition: row.position,
                });
            }
        }

        const result: GscSearchPerformanceResult = {
            rows: [...byKey.values()].sort((a, b) => b.impressions - a.impressions),
            dateRange: { startDate, endDate },
            siteUrl,
        };

        putInCache(cacheKey, result);
        return result;
    } catch (err) {
        log.warn('GSC: queryGscSearchPerformance threw', {
            route: 'server/integrations/google-search-console/client',
            requestId,
            error: err instanceof Error ? err.message : String(err),
        });
        return null;
    }
}

// ─── GA4 runReport ────────────────────────────────────────────────────────

interface Ga4DimValue { value: string }
interface Ga4MetValue { value: string }
interface Ga4ApiRow {
    dimensionValues: Ga4DimValue[];
    metricValues: Ga4MetValue[];
}
interface Ga4ApiResponse { rows?: Ga4ApiRow[] }

export async function queryGa4PageMetrics(requestId?: string): Promise<Ga4PageMetricsResult | null> {
    if (!isGa4Configured()) return null;

    const cacheKey = 'ga4:pages';
    const cached = getFromCache<Ga4PageMetricsResult>(cacheKey);
    if (cached) return cached;

    const key = loadKey();
    if (!key) return null;

    const propertyId = process.env.GA4_PROPERTY_ID!.trim();
    const siteOrigin = (() => {
        try { return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.pl').origin; }
        catch { return 'https://artmedicalcenter.pl'; }
    })();

    try {
        const token = await getAccessToken(key, [GA4_SCOPE]);

        const res = await fetch(`${GA4_BASE}/v1beta/properties/${propertyId}:runReport`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                dateRanges: [{ startDate: '28daysAgo', endDate: 'today' }],
                dimensions: [{ name: 'pagePath' }],
                metrics: [{ name: 'sessions' }, { name: 'bounceRate' }],
                limit: 1000,
            }),
            signal: AbortSignal.timeout(20_000),
        });

        if (!res.ok) {
            const body = await res.text().catch(() => '');
            log.warn('GA4: runReport failed', {
                route: 'server/integrations/google-search-console/client',
                requestId,
                status: res.status,
                body: body.slice(0, 400),
            });
            return null;
        }

        const data = (await res.json()) as Ga4ApiResponse;
        const byKey = new Map<string, Ga4PageRow>();

        for (const row of data.rows ?? []) {
            const path = row.dimensionValues[0]?.value ?? '';
            const pageKey = urlToPageKey(`${siteOrigin}${path}`);
            if (!pageKey) continue;

            const sessions = parseInt(row.metricValues[0]?.value ?? '0', 10);
            const bounceRate = parseFloat(row.metricValues[1]?.value ?? '0');

            const prev = byKey.get(pageKey);
            if (prev) {
                const total = prev.sessions + sessions;
                byKey.set(pageKey, {
                    pageKey,
                    path,
                    sessions: total,
                    bounceRate:
                        total > 0
                            ? (prev.bounceRate * prev.sessions + bounceRate * sessions) / total
                            : 0,
                });
            } else {
                byKey.set(pageKey, { pageKey, path, sessions, bounceRate });
            }
        }

        const result: Ga4PageMetricsResult = {
            rows: [...byKey.values()].sort((a, b) => b.sessions - a.sessions),
            propertyId,
        };

        putInCache(cacheKey, result);
        return result;
    } catch (err) {
        log.warn('GA4: queryGa4PageMetrics threw', {
            route: 'server/integrations/google-search-console/client',
            requestId,
            error: err instanceof Error ? err.message : String(err),
        });
        return null;
    }
}
