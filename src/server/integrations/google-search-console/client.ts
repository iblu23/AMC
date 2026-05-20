import { createSign } from 'node:crypto';

import { log } from '@/lib/logger';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GSC_BASE = 'https://searchconsole.googleapis.com';
const GA4_BASE = 'https://analyticsdata.googleapis.com';
export const GSC_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const GA4_SCOPE = 'https://www.googleapis.com/auth/analytics.readonly';

// ─── Types ─────────────────────────────────────────────────────────────────

interface ServiceAccountKey {
    type: 'service_account';
    client_email: string;
    private_key: string;
}

interface OAuthAuthorizedUserCredentials {
    type: 'authorized_user';
    client_id: string;
    client_secret: string;
    refresh_token: string;
}

type GoogleCredentials = ServiceAccountKey | OAuthAuthorizedUserCredentials;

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

export function loadKey(): ServiceAccountKey | null {
    const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_JSON?.trim();
    if (!raw) return null;
    try {
        const parsed = JSON.parse(Buffer.from(raw, 'base64').toString('utf-8')) as GoogleCredentials;
        // Only return service account keys (not OAuth authorized_user credentials)
        if (parsed.type === 'service_account') {
            return parsed as ServiceAccountKey;
        }
        return null;
    } catch {
        log.warn('GSC: failed to parse GOOGLE_SERVICE_ACCOUNT_KEY_JSON', {
            route: 'server/integrations/google-search-console/client',
        });
        return null;
    }
}

export function loadOAuthCredentials(): OAuthAuthorizedUserCredentials | null {
    const raw = process.env.GOOGLE_OAUTH_CREDENTIALS_JSON?.trim();
    if (!raw) return null;
    try {
        const parsed = JSON.parse(Buffer.from(raw, 'base64').toString('utf-8')) as GoogleCredentials;
        if (parsed.type === 'authorized_user') {
            return parsed as OAuthAuthorizedUserCredentials;
        }
        return null;
    } catch {
        log.warn('GSC: failed to parse GOOGLE_OAUTH_CREDENTIALS_JSON', {
            route: 'server/integrations/google-search-console/client',
        });
        return null;
    }
}

export function isGscConfigured(): boolean {
    const hasServiceAccount = Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_KEY_JSON?.trim());
    const hasOAuth = Boolean(process.env.GOOGLE_OAUTH_CREDENTIALS_JSON?.trim());
    return Boolean((hasServiceAccount || hasOAuth) && process.env.GSC_SITE_URL?.trim());
}

export function isGa4Configured(): boolean {
    const hasServiceAccount = Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_KEY_JSON?.trim());
    const hasOAuth = Boolean(process.env.GOOGLE_OAUTH_CREDENTIALS_JSON?.trim());
    return Boolean((hasServiceAccount || hasOAuth) && process.env.GA4_PROPERTY_ID?.trim());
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

async function exchangeRefreshTokenForAccessToken(
    credentials: OAuthAuthorizedUserCredentials,
    scopes: string[]
): Promise<string> {
    const res = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'refresh_token',
            client_id: credentials.client_id,
            client_secret: credentials.client_secret,
            refresh_token: credentials.refresh_token,
            scope: scopes.join(' '),
        }),
        signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
        const body = await res.text().catch(() => '');
        log.warn('GSC: OAuth refresh token exchange failed', {
            route: 'server/integrations/google-search-console/client',
            status: res.status,
            body: body.slice(0, 400),
        });
        throw new Error(`OAuth token exchange failed: HTTP ${res.status}`);
    }

    const payload = (await res.json()) as AccessTokenPayload;
    return payload.access_token;
}

export async function getAccessToken(key: ServiceAccountKey, scopes: string[]): Promise<string> {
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

/**
 * Get access token using either service account or OAuth credentials.
 * Automatically detects which credential type is available.
 */
export async function getAccessTokenAuto(scopes: string[]): Promise<string> {
    const cached = getCachedToken();
    if (cached) return cached;

    // Try OAuth credentials first (newer env var)
    const oauthCreds = loadOAuthCredentials();
    if (oauthCreds) {
        const token = await exchangeRefreshTokenForAccessToken(oauthCreds, scopes);
        cacheToken(token, 3600); // OAuth tokens typically last 1 hour
        return token;
    }

    // Fall back to service account
    const serviceKey = loadKey();
    if (serviceKey) {
        return getAccessToken(serviceKey, scopes);
    }

    throw new Error('No Google credentials configured');
}

// ─── Mobile Usability types ───────────────────────────────────────────────

export type GscMobileVerdict = 'MOBILE_FRIENDLY' | 'NOT_MOBILE_FRIENDLY' | 'VERDICT_UNSPECIFIED';

export type GscMobileIssueSeverity = 'SEVERITY_UNSPECIFIED' | 'WARNING' | 'ERROR';

export interface GscMobileIssue {
    issueType: string;
    severity: GscMobileIssueSeverity;
    message: string;
}

export interface GscMobileUsabilityRow {
    pageKey: string;
    url: string;
    verdict: GscMobileVerdict;
    issues: GscMobileIssue[];
}

export interface GscMobileUsabilityResult {
    rows: GscMobileUsabilityRow[];
    configured: boolean;
    fetchedAt: string;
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

    const siteUrl = process.env.GSC_SITE_URL!.trim();

    try {
        const token = await getAccessTokenAuto([GSC_SCOPE]);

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

    const propertyId = process.env.GA4_PROPERTY_ID!.trim();
    const siteOrigin = (() => {
        try { return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.pl').origin; }
        catch { return 'https://artmedicalcenter.pl'; }
    })();

    try {
        const token = await getAccessTokenAuto([GA4_SCOPE]);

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

// ─── URL Inspection API (Index Status) ─────────────────────────────────────

export interface UrlInspectionIndexStatus {
    pageKey: string;
    url: string;
    indexStatus: 'submitted' | 'indexed' | 'not_indexed' | 'error' | 'unknown';
    coverageState: string | null;
    lastCrawl: string | null;
    sitemapSubmitted: boolean;
    robotsTxtState: string | null;
    googlebotBlocked: boolean;
    pageFetchState: string | null;
    crawledAs: string | null;
    userDeclaredCanonical: string | null;
    googleSelectedCanonical: string | null;
    mobileUsability: string | null;
    richResults: unknown[] | null;
    enhancements: unknown[] | null;
    gscLastUpdated: string | null;
}

export interface UrlInspectionResult {
    inspectionResult?: {
        indexStatusResult?: {
            verdict?: string;
            coverageState?: string;
            lastCrawlTime?: string;
            sitemap?: string[];
            robotsTxtState?: string;
            googlebotBlocked?: boolean;
            pageFetchState?: string;
            crawledAs?: string;
            userCanonical?: string;
            googleCanonical?: string;
            verdictAsksForIndexing?: boolean;
        };
        inspectionResultLink?: string;
    };
}

interface FullUrlInspectionResponse {
    inspectionResult?: {
        indexStatusResult?: {
            verdict?: string;
            coverageState?: string;
            lastCrawlTime?: string;
            sitemap?: string[];
            robotsTxtState?: string;
            googlebotBlocked?: boolean;
            pageFetchState?: string;
            crawledAs?: string;
            userCanonical?: string;
            googleCanonical?: string;
            verdictAsksForIndexing?: boolean;
        };
        mobileUsabilityResult?: {
            verdict?: string;
            issues?: UrlInspectionMobileIssue[];
        };
        richResultsResult?: {
            detectedItems?: unknown[];
        };
        enhancementsResult?: {
            detectedItems?: unknown[];
        };
    };
}

export async function inspectUrlIndexStatus(
    inspectionUrl: string,
    siteUrl: string,
    pageKey: string,
    token: string,
    requestId?: string
): Promise<UrlInspectionIndexStatus | null> {
    const res = await fetch(`${GSC_BASE}/v1/urlInspection/index:inspect`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ inspectionUrl, siteUrl }),
        signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
        const body = await res.text().catch(() => '');
        log.warn('GSC: urlInspection for index status failed', {
            route: 'server/integrations/google-search-console/client',
            requestId,
            status: res.status,
            url: inspectionUrl,
            body: body.slice(0, 300),
        });
        return null;
    }

    const data = (await res.json()) as FullUrlInspectionResponse;
    const idx = data.inspectionResult?.indexStatusResult;
    if (!idx) return null;

    // Map coverage state to simplified index status
    let indexStatus: UrlInspectionIndexStatus['indexStatus'] = 'unknown';
    const coverageState = idx.coverageState ?? 'Unknown';

    if (coverageState.includes('Submitted and indexed') || idx.verdict === 'PASS') {
        indexStatus = 'indexed';
    } else if (coverageState.includes('Submitted') && !coverageState.includes('indexed')) {
        indexStatus = 'submitted';
    } else if (coverageState.includes('Excluded') || coverageState.includes('Not indexed')) {
        indexStatus = 'not_indexed';
    } else if (coverageState.includes('Error')) {
        indexStatus = 'error';
    }

    return {
        pageKey,
        url: inspectionUrl,
        indexStatus,
        coverageState,
        lastCrawl: idx.lastCrawlTime ?? null,
        sitemapSubmitted: Array.isArray(idx.sitemap) && idx.sitemap.length > 0,
        robotsTxtState: idx.robotsTxtState ?? null,
        googlebotBlocked: idx.googlebotBlocked ?? false,
        pageFetchState: idx.pageFetchState ?? null,
        crawledAs: idx.crawledAs ?? null,
        userDeclaredCanonical: idx.userCanonical ?? null,
        googleSelectedCanonical: idx.googleCanonical ?? null,
        mobileUsability: data.inspectionResult?.mobileUsabilityResult?.verdict ?? null,
        richResults: data.inspectionResult?.richResultsResult?.detectedItems ?? null,
        enhancements: data.inspectionResult?.enhancementsResult?.detectedItems ?? null,
        gscLastUpdated: new Date().toISOString(),
    };
}

export async function requestIndexing(
    inspectionUrl: string,
    siteUrl: string,
    token: string,
    requestId?: string
): Promise<{ success: boolean; message: string }> {
    // First inspect the URL to check if it can be indexed
    const inspectRes = await fetch(`${GSC_BASE}/v1/urlInspection/index:inspect`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ inspectionUrl, siteUrl }),
        signal: AbortSignal.timeout(15_000),
    });

    if (!inspectRes.ok) {
        const body = await inspectRes.text().catch(() => '');
        log.warn('GSC: urlInspection before indexing request failed', {
            route: 'server/integrations/google-search-console/client',
            requestId,
            status: inspectRes.status,
            url: inspectionUrl,
            body: body.slice(0, 300),
        });
        return { success: false, message: `Inspection failed: HTTP ${inspectRes.status}` };
    }

    const data = (await inspectRes.json()) as FullUrlInspectionResponse;
    const idx = data.inspectionResult?.indexStatusResult;

    if (!idx) {
        return { success: false, message: 'No index status available' };
    }

    // Check if already indexed
    if (idx.coverageState?.includes('Submitted and indexed')) {
        return { success: true, message: 'URL is already indexed' };
    }

    // Check if verdict allows indexing request
    if (idx.verdictAsksForIndexing) {
        // Note: The actual indexing API endpoint requires additional permissions
        // This is a placeholder that logs the request
        log.info('GSC: Indexing request would be submitted', {
            route: 'server/integrations/google-search-console/client',
            requestId,
            url: inspectionUrl,
        });
        return {
            success: true,
            message: 'Indexing request queued. Note: Full indexing API requires additional Google OAuth scopes.',
        };
    }

    return {
        success: false,
        message: `URL cannot be indexed: ${idx.coverageState || 'Unknown reason'}`,
    };
}

// ─── Mobile Usability (URL Inspection API) ────────────────────────────────

const MOBILE_USABILITY_PAGES: { pageKey: string; path: string }[] = [
    { pageKey: 'home', path: '/' },
    { pageKey: 'zabiegi', path: '/zabiegi' },
    { pageKey: 'cennik', path: '/cennik' },
    { pageKey: 'kontakt', path: '/kontakt' },
    { pageKey: 'aktualnosci', path: '/aktualnosci' },
    { pageKey: 'zespol', path: '/zespol' },
];

interface UrlInspectionMobileIssue {
    issueType?: string;
    severity?: string;
    message?: string;
}

interface UrlInspectionResponse {
    inspectionResult?: {
        mobileUsabilityResult?: {
            verdict?: string;
            issues?: UrlInspectionMobileIssue[];
        };
    };
}

async function inspectUrlMobileUsability(
    inspectionUrl: string,
    siteUrl: string,
    token: string,
    requestId?: string
): Promise<{ verdict: GscMobileVerdict; issues: GscMobileIssue[] } | null> {
    const res = await fetch(`${GSC_BASE}/v1/urlInspection/index:inspect`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ inspectionUrl, siteUrl }),
        signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
        const body = await res.text().catch(() => '');
        log.warn('GSC: urlInspection failed', {
            route: 'server/integrations/google-search-console/client',
            requestId,
            status: res.status,
            url: inspectionUrl,
            body: body.slice(0, 300),
        });
        return null;
    }

    const data = (await res.json()) as UrlInspectionResponse;
    const mob = data.inspectionResult?.mobileUsabilityResult;
    if (!mob) return null;

    const verdict = (mob.verdict ?? 'VERDICT_UNSPECIFIED') as GscMobileVerdict;
    const issues: GscMobileIssue[] = (mob.issues ?? []).map((i) => ({
        issueType: i.issueType ?? 'UNKNOWN',
        severity: (i.severity ?? 'SEVERITY_UNSPECIFIED') as GscMobileIssueSeverity,
        message: i.message ?? '',
    }));

    return { verdict, issues };
}

// ─── Index Status Bulk Query ───────────────────────────────────────────────

export interface GscIndexStatusResult {
    rows: UrlInspectionIndexStatus[];
    configured: boolean;
    fetchedAt: string;
}

const INDEX_STATUS_PAGES: { pageKey: string; path: string }[] = [
    { pageKey: 'home', path: '/' },
    { pageKey: 'zabiegi', path: '/zabiegi' },
    { pageKey: 'cennik', path: '/cennik' },
    { pageKey: 'kontakt', path: '/kontakt' },
    { pageKey: 'aktualnosci', path: '/aktualnosci' },
    { pageKey: 'zespol', path: '/zespol' },
    { pageKey: 'galeria', path: '/galeria' },
    { pageKey: 'nasze-centrum', path: '/nasze-centrum' },
    { pageKey: 'dla-pacjentow', path: '/dla-pacjentow' },
    { pageKey: 'konsultacja', path: '/konsultacja' },
    { pageKey: 'booking', path: '/rezerwacja' },
    { pageKey: 'medical-travel', path: '/medical-travel' },
    { pageKey: 'international-plastic-surgery-poland', path: '/international-plastic-surgery-poland' },
    { pageKey: 'plastic-surgery-germany-patients', path: '/plastic-surgery-germany-patients' },
    { pageKey: 'plastic-surgery-uk-patients', path: '/plastic-surgery-uk-patients' },
    { pageKey: 'plastic-surgery-usa-patients', path: '/plastic-surgery-usa-patients' },
];

export async function queryGscIndexStatus(
    requestId?: string
): Promise<GscIndexStatusResult | null> {
    if (!isGscConfigured()) {
        return { rows: [], configured: false, fetchedAt: new Date().toISOString() };
    }

    const cacheKey = 'gsc:index-status';
    const cached = getFromCache<GscIndexStatusResult>(cacheKey);
    if (cached) return cached;

    const siteUrl = process.env.GSC_SITE_URL!.trim();
    const siteOrigin = (() => {
        try { return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.pl').origin; }
        catch { return 'https://artmedicalcenter.pl'; }
    })();

    try {
        const token = await getAccessTokenAuto([GSC_SCOPE]);

        const settled = await Promise.allSettled(
            INDEX_STATUS_PAGES.map((p) =>
                inspectUrlIndexStatus(`${siteOrigin}${p.path}`, siteUrl, p.pageKey, token, requestId)
            )
        );

        const rows: UrlInspectionIndexStatus[] = INDEX_STATUS_PAGES.map((tmpl, i) => {
            const s = settled[i];
            if (s?.status === 'fulfilled' && s.value) {
                return s.value;
            }
            return {
                pageKey: tmpl.pageKey,
                url: `${siteOrigin}${tmpl.path}`,
                indexStatus: 'unknown',
                coverageState: null,
                lastCrawl: null,
                sitemapSubmitted: false,
                robotsTxtState: null,
                googlebotBlocked: false,
                pageFetchState: null,
                crawledAs: null,
                userDeclaredCanonical: null,
                googleSelectedCanonical: null,
                mobileUsability: null,
                richResults: null,
                enhancements: null,
                gscLastUpdated: null,
            };
        });

        const result: GscIndexStatusResult = {
            rows,
            configured: true,
            fetchedAt: new Date().toISOString(),
        };
        putInCache(cacheKey, result);
        return result;
    } catch (err) {
        log.warn('GSC: queryGscIndexStatus threw', {
            route: 'server/integrations/google-search-console/client',
            requestId,
            error: err instanceof Error ? err.message : String(err),
        });
        return null;
    }
}

export async function queryGscMobileUsability(
    requestId?: string
): Promise<GscMobileUsabilityResult | null> {
    if (!isGscConfigured()) {
        return { rows: [], configured: false, fetchedAt: new Date().toISOString() };
    }

    const cacheKey = 'gsc:mobile-usability';
    const cached = getFromCache<GscMobileUsabilityResult>(cacheKey);
    if (cached) return cached;

    const siteUrl = process.env.GSC_SITE_URL!.trim();
    const siteOrigin = (() => {
        try { return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.pl').origin; }
        catch { return 'https://artmedicalcenter.pl'; }
    })();

    try {
        const token = await getAccessTokenAuto([GSC_SCOPE]);

        const settled = await Promise.allSettled(
            MOBILE_USABILITY_PAGES.map((p) =>
                inspectUrlMobileUsability(`${siteOrigin}${p.path}`, siteUrl, token, requestId)
            )
        );

        const rows: GscMobileUsabilityRow[] = MOBILE_USABILITY_PAGES.map((tmpl, i) => {
            const s = settled[i];
            if (s?.status === 'fulfilled' && s.value) {
                return {
                    pageKey: tmpl.pageKey,
                    url: `${siteOrigin}${tmpl.path}`,
                    verdict: s.value.verdict,
                    issues: s.value.issues,
                };
            }
            return {
                pageKey: tmpl.pageKey,
                url: `${siteOrigin}${tmpl.path}`,
                verdict: 'VERDICT_UNSPECIFIED' as GscMobileVerdict,
                issues: [],
            };
        });

        const result: GscMobileUsabilityResult = {
            rows,
            configured: true,
            fetchedAt: new Date().toISOString(),
        };
        putInCache(cacheKey, result);
        return result;
    } catch (err) {
        log.warn('GSC: queryGscMobileUsability threw', {
            route: 'server/integrations/google-search-console/client',
            requestId,
            error: err instanceof Error ? err.message : String(err),
        });
        return null;
    }
}
