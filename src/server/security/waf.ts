import type { NextRequest } from 'next/server';
import { getClientIp } from '@/server/utils/rateLimit';

export type WafMode = 'off' | 'monitor' | 'enforce';
export type WafRateLimitSource = 'endpoint' | 'cf' | 'http-flood';

type WafAction = 'allow' | 'monitor' | 'challenge' | 'block' | 'rate_limited';

type WafCategory =
    | 'owasp-sqli'
    | 'owasp-xss'
    | 'owasp-lfi-rfi'
    | 'owasp-csrf-bypass'
    | 'phi-protection'
    | 'hl7-fhir-abuse'
    | 'bot-management'
    | 'session-hijack'
    | 'geo-block'
    | 'ddos-rate-limit'
    | 'virtual-patch';

export interface WafRuleMatch {
    ruleId: string;
    category: WafCategory;
    score: number;
    value: string;
}

export interface WafDecision {
    mode: WafMode;
    action: WafAction;
    statusCode: number;
    anomalyScore: number;
    wouldBlock: boolean;
    reason: string;
    matches: WafRuleMatch[];
    retryAfterSeconds?: number;
    rateLimitSource?: WafRateLimitSource;
}

type WafRule = {
    ruleId: string;
    category: WafCategory;
    score: number;
    regex: RegExp;
    value: string;
};

type SlidingWindowResult = {
    allowed: boolean;
    retryAfterSeconds: number;
    remaining: number;
};

type SessionFingerprint = {
    userAgent: string;
    ipAddress: string;
    seenAt: number;
};

type EndpointRateRule = {
    id: string;
    prefix: string;
    limit: number;
    windowMs: number;
};

type HttpFloodRule = {
    id: string;
    keyPrefix: string;
    limit: number;
    windowMs: number;
};

const globalWafStore = globalThis as unknown as {
    __amcWafSlidingWindows?: Map<string, number[]>;
    __amcSessionFingerprint?: Map<string, SessionFingerprint>;
};

const slidingWindowStore = globalWafStore.__amcWafSlidingWindows ?? new Map<string, number[]>();
globalWafStore.__amcWafSlidingWindows = slidingWindowStore;

const sessionFingerprintStore =
    globalWafStore.__amcSessionFingerprint ?? new Map<string, SessionFingerprint>();
globalWafStore.__amcSessionFingerprint = sessionFingerprintStore;

const DEFAULT_ALLOWED_COUNTRIES = [
    'PL',
    'DE',
    'GB',
    'US',
    'IE',
    'NL',
    'SE',
    'NO',
    'DK',
    'FR',
    'CH',
    'AT',
    'CZ',
    'SK',
    'LT',
    'LV',
    'EE',
];

// Cloudflare WAF: High-risk countries to block
const HIGH_RISK_COUNTRIES = new Set(['CN', 'RU', 'KP']);

const BOT_PROTECTED_PREFIXES = [
    '/api/patients',
    '/api/bookings',
    '/api/medieval-travel',
];

const GEO_BLOCK_EXEMPT_PREFIXES = [
    '/api/chatbot/status',
    '/api/sitemap',
    '/api/consent',
    '/api/auth/login',
];

const ENDPOINT_RATE_RULES: EndpointRateRule[] = [
    { id: 'ehr-patients', prefix: '/api/patients', limit: 45, windowMs: 60_000 },
    { id: 'ehr-bookings', prefix: '/api/bookings', limit: 80, windowMs: 60_000 },
];

const HTTP_FLOOD_RULES: HttpFloodRule[] = [
    {
        id: 'ddos-http-flood-api-burst',
        keyPrefix: 'http-flood:api:burst',
        limit: 120,
        windowMs: 10_000,
    },
    {
        id: 'ddos-http-flood-api-sustained',
        keyPrefix: 'http-flood:api:sustained',
        limit: 600,
        windowMs: 60_000,
    },
    {
        id: 'ddos-http-flood-path-burst',
        keyPrefix: 'http-flood:path:burst',
        limit: 80,
        windowMs: 10_000,
    },
];

/** Do not count these paths toward aggregate API flood windows (burst/sustained). Still subject to per-path burst and route rate limits. */
const HTTP_FLOOD_AGGREGATE_EXEMPT_PATHS = new Set<string>(['/api/visits']);
/** SSE streams should not be treated as short-burst flood traffic. */
const HTTP_FLOOD_EXEMPT_PATHS = new Set<string>(['/api/procedures/price-list/updates']);

/** Procedure CMS document + nested resources; not aggregate listing/mutation sub-APIs. */
const WAF_PROCEDURE_TRUST_EXCLUDED_PREFIXES = [
    '/api/procedures/categories',
    '/api/procedures/doctors',
    '/api/procedures/price-list',
    '/api/procedures/bulk',
    '/api/procedures/reorder',
    '/api/procedures/export',
    '/api/procedures/import',
    '/api/procedures/featured',
    '/api/procedures/doctor-prices',
    '/api/procedures/check-slug',
] as const;

function isExcludedProcedureTrustPath(pathname: string): boolean {
    return WAF_PROCEDURE_TRUST_EXCLUDED_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
}

const OWASP_RULES: WafRule[] = [
    {
        ruleId: 'owasp-sqli-001',
        category: 'owasp-sqli',
        score: 40,
        // More precise SQLi patterns that require clear SQL context
        // Use (?<!-)--(?!-) so multipart boundaries (----WebKit…) do not trip on "--"
        regex: /(?:\bunion\s+\bselect\b|\bselect\s+.*\bfrom\b|\bdrop\s+\btable\b|\binsert\s+\binto\b|\bupdate\s+.*\bset\b|\bor\s+1\s*=\s*1\b|(?<!-)--(?!-)|\/\*|\*\/|\bbenchmark\s*\(|\bsleep\s*\()/i,
        value: 'query+headers',
    },
    {
        ruleId: 'owasp-xss-001',
        category: 'owasp-xss',
        score: 35,
        regex: /(?:<\s*script\b|javascript:|on\w+\s*=|<\s*img\b[^>]+onerror=|<\s*svg\b[^>]*onload=|document\.(?:cookie|location)|window\.(?:location|open))/i,
        value: 'query+headers',
    },
    {
        ruleId: 'owasp-lfi-rfi-001',
        category: 'owasp-lfi-rfi',
        score: 45,
        regex: /(?:\.\.\/|\.\.\\|%2e%2e%2f|%2e%2e\\|\b(?:file|php|data|zip|phar):\/\/|\/etc\/passwd|\/proc\/self\/environ)/i,
        value: 'query+headers',
    },
];

const PHI_AND_FHIR_RULES: WafRule[] = [
    {
        ruleId: 'phi-mrn-001',
        category: 'phi-protection',
        score: 20,
        regex: /\b(?:mrn|medical\s*record\s*number)\s*[:#-]?\s*[0-9]{6,12}\b/i,
        value: 'query+headers',
    },
    {
        ruleId: 'phi-icd10-001',
        category: 'phi-protection',
        score: 15,
        regex: /\b[A-TV-Z][0-9][0-9AB](?:\.[0-9A-TV-Z]{1,4})?\b/i,
        value: 'query+headers',
    },
    {
        ruleId: 'fhir-abuse-001',
        category: 'hl7-fhir-abuse',
        score: 35,
        regex: /(?:\/$everything\b|[?&]_include=\*|[?&]_revinclude=\*|[?&]_elements=\*|[?&]_count=(?:[5-9][0-9]{2,}|\d{4,})|\/$export\b)/i,
        value: 'path+query',
    },
];

const DDOS_SIGNATURE_RULES: WafRule[] = [
    {
        ruleId: 'ddos-http-flood-001',
        category: 'ddos-rate-limit',
        score: 30,
        regex: /(?:masscan|nmap|sqlmap|nikto|acunetix|dirbuster|gobuster|wpscan|zgrab)/i,
        value: 'user-agent',
    },
];

// Cloudflare WAF: SQLi blocking rules
const CLOUDFLARE_SQLI_RULES: WafRule[] = [
    {
        ruleId: 'cf-sqli-001',
        category: 'owasp-sqli',
        score: 50,
        regex: /(?:\bunion\s+select\b|\bselect\s+.+\bfrom\b|\bdrop\s+\btable\b|\binsert\s+\binto\b|\bupdate\s+.+\bset\b|\bor\s+1\s*=\s*1\b)/i,
        value: 'query',
    },
    {
        ruleId: 'cf-sqli-002',
        category: 'owasp-sqli',
        score: 45,
        // Only match '1=1' when it's clearly in a SQL-like context (quoted strings, OR/AND operators)
        regex: /(?:'\s*(?:or|and)\s*'\s*['"]?1\s*=\s*1['"]?|\bor\s+['"]?\d+\s*=\s*\d+\b|\bwhere\s+\d+\s*=\s*\d+)/i,
        value: 'query',
    },
    {
        ruleId: 'cf-xss-001',
        category: 'owasp-xss',
        score: 40,
        regex: /<script\b[^>]*>/i,
        value: 'body',
    },
];

const BOT_USER_AGENT_PATTERN =
    /(?:bot|spider|crawler|scrapy|python-requests|curl\/[\d.]+|wget|headless|selenium|playwright|puppeteer|httpclient)/i;

const SLOWLORIS_USER_AGENT_PATTERN =
    /(?:slowloris|slowhttptest|r-u-dead-yet|rudy|goldeneye|torshammer|hulk)/i;

const JS_CHALLENGE_BYPASS_HEADER = 'x-amc-bot-proof';
const CAPTCHA_HEADER = 'x-hcaptcha-token';
const CSRF_HEADER = 'x-csrf-token';
const SESSION_TTL_MS = 30 * 60_000;

// Cloudflare WAF: API rate limiting configuration
const CF_API_RATE_LIMIT = 100;
const CF_API_RATE_WINDOW_MS = 60_000;
const CF_API_RATE_LIMIT_EXEMPT_PREFIXES = [
    '/api/auth/login',
    '/api/dashboard',
    '/api/images/upload',
    // High-volume public pricing reads are additionally protected by
    // middleware route-specific limits + SSE/flood rules; keep them out of
    // the coarse aggregate provider-style bucket to reduce false positives.
    '/api/procedures/price-list',
    '/api/procedures/price-list/updates',
    // Image optimization is cache-immutable (1yr) and has dedicated per-IP
    // limits in the middleware + route handler — exclude it from the shared
    // aggregate API budget so gallery/page-load bursts don't 429 other calls.
    '/api/optimize-image',
];

function parseBlockedIps(): Set<string> {
    const configured = process.env.WAF_BLOCKED_IPS?.trim();
    if (!configured) {
        return new Set();
    }
    return new Set(
        configured
            .split(',')
            .map((ip) => ip.trim())
            .filter((ip) => ip.length > 0)
    );
}

const BLOCKED_IPS = new Set([
    // '77.236.0.60', // Blocked by Junie (2026-03-05) - Requested by User
    ...Array.from(parseBlockedIps()),
]);

function now(): number {
    return Date.now();
}

function parseWafMode(): WafMode {
    const configured = (process.env.WAF_MODE ?? 'monitor').trim().toLowerCase();
    if (configured === 'off' || configured === 'monitor' || configured === 'enforce') {
        return configured;
    }
    return 'monitor';
}

function parseDisableLoginExemptions(): boolean {
    const configured = process.env.WAF_DISABLE_LOGIN_EXEMPTIONS?.trim().toLowerCase();
    return configured === 'true';
}

function parseInteger(value: string | undefined, fallback: number): number {
    const parsed = Number.parseInt(value ?? '', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseList(value: string | undefined, fallback: string[]): string[] {
    const raw = value?.trim();
    if (!raw) {
        return fallback;
    }

    return raw
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);
}

function parseVirtualPatchRules(): WafRule[] {
    const configured = process.env.WAF_VIRTUAL_PATCH_REGEX?.trim();
    if (!configured) {
        return [];
    }

    const parsedRules: WafRule[] = [];

    configured.split(';;').forEach((segment, index) => {
        const pattern = segment.trim();
        if (!pattern) {
            return;
        }

        try {
            parsedRules.push({
                ruleId: `virtual-patch-${index + 1}`,
                category: 'virtual-patch',
                score: 90,
                regex: new RegExp(pattern, 'i'),
                value: 'custom',
            });
        } catch {
            return;
        }
    });

    return parsedRules;
}

const VIRTUAL_PATCH_RULES = parseVirtualPatchRules();

function readCookie(cookieHeader: string, key: string): string | null {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(?:^|;\\s*)${escaped}=([^;]+)`);
    const match = cookieHeader.match(pattern);
    return match?.[1] ?? null;
}

/** Prefer access token when present (often earlier in the Cookie header than admin_token). */
function readAdminSessionCookie(cookieHeader: string): string | null {
    return (
        readCookie(cookieHeader, 'admin_access_token') ?? readCookie(cookieHeader, 'admin_token')
    );
}

function formatInspectionSource(request: NextRequest, requestId: string): string {
    const host = request.headers.get('host') ?? 'localhost';
    const origin = `${request.nextUrl.protocol}//${host}`;
    const query = request.nextUrl.search ? `?${request.nextUrl.searchParams.toString()}` : '';
    const decodedQuery = Array.from(request.nextUrl.searchParams.entries())
        .map(([key, value]) => `${key}=${value}`)
        .join('&');

    return [
        `request-id:${requestId}`,
        `${request.method} ${origin}${request.nextUrl.pathname}${query}`,
        `decoded-query:${decodedQuery}`,
        `ua:${request.headers.get('user-agent') ?? ''}`,
        `origin:${request.headers.get('origin') ?? ''}`,
        `referer:${request.headers.get('referer') ?? ''}`,
        `content-type:${request.headers.get('content-type') ?? ''}`,
        `sec-fetch-site:${request.headers.get('sec-fetch-site') ?? ''}`,
        `x-forwarded-host:${request.headers.get('x-forwarded-host') ?? ''}`,
    ].join('\n');
}

function createRuleMatch(rule: WafRule): WafRuleMatch {
    return {
        ruleId: rule.ruleId,
        category: rule.category,
        score: rule.score,
        value: rule.value,
    };
}

function runRegexRules(input: string, rules: WafRule[]): WafRuleMatch[] {
    return rules.filter((rule) => rule.regex.test(input)).map((rule) => createRuleMatch(rule));
}

function isPathCovered(pathname: string, prefixes: string[]): boolean {
    return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function checkSlidingWindow(key: string, limit: number, windowMs: number): SlidingWindowResult {
    const current = now();
    const existing = slidingWindowStore.get(key) ?? [];
    const unexpired = existing.filter((timestamp) => current - timestamp < windowMs);

    if (unexpired.length >= limit) {
        const oldest = unexpired[0] ?? current;
        const retryAfterMs = Math.max(1_000, oldest + windowMs - current);
        slidingWindowStore.set(key, unexpired);

        return {
            allowed: false,
            retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
            remaining: 0,
        };
    }

    unexpired.push(current);
    slidingWindowStore.set(key, unexpired);

    return {
        allowed: true,
        retryAfterSeconds: Math.ceil(windowMs / 1000),
        remaining: Math.max(0, limit - unexpired.length),
    };
}

function evaluateCsrfBypass(request: NextRequest, authCookie: string | null): WafRuleMatch[] {
    const unsafeMethod = !['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase());
    if (!unsafeMethod || !request.nextUrl.pathname.startsWith('/api')) {
        return [];
    }

    // Exempt login endpoint from CSRF checks - login is a public endpoint
    // that must accept requests from various origins (mobile apps, direct API calls)
    if (request.nextUrl.pathname === '/api/auth/login') {
        return [];
    }

    const host = request.headers.get('host') ?? '';
    const origin = request.headers.get('origin') ?? '';
    const referer = request.headers.get('referer') ?? '';
    const secFetchSite = request.headers.get('sec-fetch-site') ?? '';
    const csrfToken = request.headers.get(CSRF_HEADER) ?? '';

    const isCrossSite = secFetchSite === 'cross-site';
    const originMismatch = Boolean(origin) && !origin.includes(host);
    const refererMismatch = Boolean(referer) && !referer.includes(host);
    const missingProof = !origin && !referer && !!authCookie && csrfToken.length === 0;

    if (isCrossSite || originMismatch || refererMismatch || missingProof) {
        return [
            {
                ruleId: 'owasp-csrf-001',
                category: 'owasp-csrf-bypass',
                score: 45,
                value: 'origin+referer+csrf-token',
            },
        ];
    }

    return [];
}

function evaluateSessionHijack(
    request: NextRequest,
    userAgent: string,
    ipAddress: string,
    authCookie: string | null
): WafRuleMatch[] {
    const unsafeMethod = !['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase());
    if (!unsafeMethod) {
        return [];
    }

    if (!authCookie) {
        return [];
    }

    const key = authCookie.slice(0, 16);
    const current = now();

    for (const [storedKey, fingerprint] of sessionFingerprintStore.entries()) {
        if (current - fingerprint.seenAt > SESSION_TTL_MS) {
            sessionFingerprintStore.delete(storedKey);
        }
    }

    const existing = sessionFingerprintStore.get(key);
    if (!existing) {
        sessionFingerprintStore.set(key, {
            userAgent,
            ipAddress,
            seenAt: current,
        });
        return [];
    }

    const sameFingerprint = existing.userAgent === userAgent && existing.ipAddress === ipAddress;
    sessionFingerprintStore.set(key, {
        userAgent,
        ipAddress,
        seenAt: current,
    });

    if (!sameFingerprint) {
        return [
            {
                ruleId: 'session-hijack-001',
                category: 'session-hijack',
                score: 50,
                value: 'token-fingerprint-drift',
            },
        ];
    }

    return [];
}

function evaluateBotSignals(
    request: NextRequest,
    userAgent: string,
    hasChallengeBypass: boolean
): WafRuleMatch[] {
    const pathname = request.nextUrl.pathname;
    if (!isPathCovered(pathname, BOT_PROTECTED_PREFIXES)) {
        return [];
    }

    const likelyBot = BOT_USER_AGENT_PATTERN.test(userAgent);
    const missingBrowserSignals =
        !request.headers.get('accept-language') ||
        !request.headers.get('sec-fetch-site') ||
        !request.headers.get('sec-fetch-mode');

    if ((likelyBot || missingBrowserSignals) && !hasChallengeBypass) {
        return [
            {
                ruleId: 'bot-mgmt-001',
                category: 'bot-management',
                score: 30,
                value: 'js-challenge-or-captcha-required',
            },
        ];
    }

    return [];
}

/**
 * Authenticated CMS writes (procedures, translations): large medical/SEO payloads.
 * Relaxes header-only OWASP/PHI/SQLi heuristics and session fingerprint checks that
 * false-positive on multipart boundaries, CDN IP drift, and mobile UA changes.
 * Any write content-type is allowed (multipart, JSON); body is not part of WAF inspection.
 */
function isTrustedAdminCmsWrite(request: NextRequest, authCookie: string | null): boolean {
    if (!authCookie) {
        return false;
    }

    const secFetchSite = (request.headers.get('sec-fetch-site') ?? '').toLowerCase();
    // Some mobile browsers/proxies emit "same-site" for first-party admin fetches.
    // Keep rejecting cross-site traffic while allowing trusted first-party contexts.
    if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'same-site') {
        return false;
    }

    const method = request.method.toUpperCase();
    const pathname = request.nextUrl.pathname;
    const normalizedPath =
        pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

    // Translation admin: JSON bodies trip XSS/SQLi heuristics; admins often switch UA (mobile / devtools).
    if (method === 'POST') {
        if (
            normalizedPath === '/api/translations/auto-translate' ||
            normalizedPath === '/api/translations/batch'
        ) {
            return true;
        }
        // Procedure editor FAQ/SEO generation: medical terminology and locale-specific
        // payloads can trigger PHI/SQLi heuristics despite being trusted admin writes.
        if (normalizedPath === '/api/ai/procedure-content-generator') {
            return true;
        }
        // Location geo-assist: city/country names + SEO prompt body trip OWASP/PHI
        // heuristics; admin-only (requireSettingsAdmin enforced in route handler).
        if (normalizedPath === '/api/ai/location-geo-assist') {
            return true;
        }
        // Local SEO combination wizard: admins switch UA (mobile / devtools) between
        // preview and generate; requireAdmin enforced in route handlers.
        if (
            normalizedPath === '/api/seo-combinations/generate' ||
            normalizedPath === '/api/seo-combinations/preview'
        ) {
            return true;
        }
        // SEO Command Center v3: large structured JSON payloads (titles, meta, geo coords,
        // schema markup, German/PL/EN medical copy) false-positive on OWASP/PHI/SQLi
        // heuristics. Auth enforced via requireAdmin in each route handler.
        if (normalizedPath.startsWith('/api/admin/seo-command-center-v3/')) {
            return true;
        }
    }

    if (method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
        if (!normalizedPath.startsWith('/api/translations/')) {
            /* fall through to procedures */
        } else if (normalizedPath.startsWith('/api/translations/config')) {
            return false;
        } else {
            const rest = normalizedPath.slice('/api/translations/'.length);
            const segments = rest.split('/').filter(Boolean);
            if (segments.length === 2) {
                return true;
            }
        }
    }

    // Create uses POST /api/procedures (no trailing segment); updates use /api/procedures/:id
    if (method === 'POST') {
        if (normalizedPath === '/api/news') {
            return true;
        }
        return normalizedPath === '/api/procedures';
    }

    if (method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
        // SEO Command Center v3: same payload characteristics as POST writes above.
        if (normalizedPath.startsWith('/api/admin/seo-command-center-v3/')) {
            return true;
        }
        // Chatbot config: large JSON system-prompt bodies can trip XSS/PHI heuristics;
        // admins often switch UA or access from CDN IPs causing session-fingerprint drift.
        if (normalizedPath === '/api/chatbot/config') {
            return true;
        }
        if (normalizedPath.startsWith('/api/news/')) {
            return true;
        }
        if (!pathname.startsWith('/api/procedures/')) {
            return false;
        }
        return !isExcludedProcedureTrustPath(pathname);
    }

    return false;
}

function evaluateBlockedIps(clientIp: string): WafRuleMatch[] {
    // Check static blocked IPs (loaded at module initialization)
    if (BLOCKED_IPS.has(clientIp)) {
        return [
            {
                ruleId: 'cf-blocked-ip-001',
                category: 'geo-block',
                score: 100,
                value: 'blocked-ip-list',
            },
        ];
    }
    // Check dynamic blocked IPs from environment (for testability)
    const dynamicBlocked = parseBlockedIps();
    if (dynamicBlocked.has(clientIp)) {
        return [
            {
                ruleId: 'cf-blocked-ip-001',
                category: 'geo-block',
                score: 100,
                value: 'blocked-ip-list',
            },
        ];
    }
    return [];
}

function evaluateHighRiskCountries(geoCountry: string): WafRuleMatch[] {
    const normalizedCountry = geoCountry.trim().toUpperCase();
    if (!normalizedCountry) {
        return [];
    }
    if (HIGH_RISK_COUNTRIES.has(normalizedCountry)) {
        return [
            {
                ruleId: 'cf-high-risk-country-001',
                category: 'geo-block',
                score: 75,
                value: normalizedCountry,
            },
        ];
    }
    return [];
}

function evaluateGeoBlocking(pathname: string, geoCountry: string): WafRuleMatch[] {
    if (!pathname.startsWith('/api')) {
        return [];
    }

    if (isPathCovered(pathname, GEO_BLOCK_EXEMPT_PREFIXES)) {
        return [];
    }

    const normalizedCountry = geoCountry.trim().toUpperCase();
    if (!normalizedCountry) {
        return [];
    }

    const allowedCountries = new Set(
        parseList(process.env.WAF_ALLOWED_COUNTRIES, DEFAULT_ALLOWED_COUNTRIES).map((country) =>
            country.toUpperCase()
        )
    );

    if (!allowedCountries.has(normalizedCountry)) {
        return [
            {
                ruleId: 'geo-block-001',
                category: 'geo-block',
                score: 35,
                value: normalizedCountry,
            },
        ];
    }

    return [];
}

// Cloudflare WAF: API rate limiting (100 requests per minute)
function evaluateCloudflareApiRateLimit(
    pathname: string,
    clientIp: string
): SlidingWindowResult | null {
    if (!pathname.startsWith('/api/')) {
        return null;
    }

    if (isPathCovered(pathname, CF_API_RATE_LIMIT_EXEMPT_PREFIXES)) {
        return null;
    }

    return checkSlidingWindow(`cf-api:${clientIp}`, CF_API_RATE_LIMIT, CF_API_RATE_WINDOW_MS);
}

function evaluateEndpointRateLimit(pathname: string, clientIp: string): SlidingWindowResult | null {
    const matched = ENDPOINT_RATE_RULES.find(
        (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
    );

    if (!matched) {
        return null;
    }

    const limit = parseInteger(process.env.WAF_EHR_RATE_LIMIT, matched.limit);
    const windowMs = parseInteger(process.env.WAF_EHR_RATE_WINDOW_MS, matched.windowMs);
    return checkSlidingWindow(`${matched.id}:${clientIp}`, limit, windowMs);
}

function evaluateHttpFlood(
    pathname: string,
    clientIp: string
): {
    matches: WafRuleMatch[];
    retryAfterSeconds?: number;
} {
    if (!pathname.startsWith('/api')) {
        return { matches: [] };
    }
    if (HTTP_FLOOD_EXEMPT_PATHS.has(pathname)) {
        return { matches: [] };
    }

    const skipAggregateFlood = HTTP_FLOOD_AGGREGATE_EXEMPT_PATHS.has(pathname);

    const ruleConfigs: {
        rule: HttpFloodRule;
        limit: number;
        windowMs: number;
        key: string;
        value: string;
    }[] = [];

    if (!skipAggregateFlood) {
        ruleConfigs.push(
            {
                rule: HTTP_FLOOD_RULES[0],
                limit: parseInteger(
                    process.env.WAF_HTTP_FLOOD_API_BURST_LIMIT,
                    HTTP_FLOOD_RULES[0].limit
                ),
                windowMs: parseInteger(
                    process.env.WAF_HTTP_FLOOD_API_BURST_WINDOW_MS,
                    HTTP_FLOOD_RULES[0].windowMs
                ),
                key: `${HTTP_FLOOD_RULES[0].keyPrefix}:${clientIp}`,
                value: `${pathname}:api-burst`,
            },
            {
                rule: HTTP_FLOOD_RULES[1],
                limit: parseInteger(
                    process.env.WAF_HTTP_FLOOD_API_SUSTAINED_LIMIT,
                    HTTP_FLOOD_RULES[1].limit
                ),
                windowMs: parseInteger(
                    process.env.WAF_HTTP_FLOOD_API_SUSTAINED_WINDOW_MS,
                    HTTP_FLOOD_RULES[1].windowMs
                ),
                key: `${HTTP_FLOOD_RULES[1].keyPrefix}:${clientIp}`,
                value: `${pathname}:api-sustained`,
            }
        );
    }

    ruleConfigs.push({
        rule: HTTP_FLOOD_RULES[2],
        limit: parseInteger(process.env.WAF_HTTP_FLOOD_PATH_BURST_LIMIT, HTTP_FLOOD_RULES[2].limit),
        windowMs: parseInteger(
            process.env.WAF_HTTP_FLOOD_PATH_BURST_WINDOW_MS,
            HTTP_FLOOD_RULES[2].windowMs
        ),
        key: `${HTTP_FLOOD_RULES[2].keyPrefix}:${clientIp}:${pathname}`,
        value: pathname,
    });

    const matches: WafRuleMatch[] = [];
    let retryAfterSeconds: number | undefined;

    ruleConfigs.forEach((config) => {
        const result = checkSlidingWindow(config.key, config.limit, config.windowMs);
        if (!result.allowed) {
            matches.push({
                ruleId: config.rule.id,
                category: 'ddos-rate-limit',
                score: 45,
                value: config.value,
            });
            retryAfterSeconds = Math.max(retryAfterSeconds ?? 0, result.retryAfterSeconds);
        }
    });

    return { matches, retryAfterSeconds };
}

function evaluateSlowlorisSignals(request: NextRequest, clientIp: string): WafRuleMatch[] {
    if (!request.nextUrl.pathname.startsWith('/api')) {
        return [];
    }

    const userAgent = request.headers.get('user-agent') ?? '';
    const connection = (request.headers.get('connection') ?? '').toLowerCase();
    const keepAlive = request.headers.get('keep-alive') ?? '';
    const contentLengthRaw = request.headers.get('content-length') ?? '';
    const contentType = request.headers.get('content-type') ?? '';
    const transferEncoding = (request.headers.get('transfer-encoding') ?? '').toLowerCase();
    const method = request.method.toUpperCase();

    const toolDetected = SLOWLORIS_USER_AGENT_PATTERN.test(userAgent);
    const keepAliveTimeoutMatch = keepAlive.match(/(?:^|[,;\s])timeout=(\d+)/i);
    const keepAliveMaxMatch = keepAlive.match(/(?:^|[,;\s])max=(\d+)/i);
    const keepAliveTimeout = Number.parseInt(keepAliveTimeoutMatch?.[1] ?? '', 10);
    const keepAliveMax = Number.parseInt(keepAliveMaxMatch?.[1] ?? '', 10);
    const suspiciousKeepAlive =
        connection.includes('keep-alive') &&
        ((Number.isFinite(keepAliveTimeout) && keepAliveTimeout >= 120) ||
            (Number.isFinite(keepAliveMax) && keepAliveMax >= 1_000));

    const hasBody = ['POST', 'PUT', 'PATCH'].includes(method);
    const contentLength = Number.parseInt(contentLengthRaw, 10);
    const suspiciousBodyFraming =
        hasBody &&
        !contentType &&
        (transferEncoding.includes('chunked') ||
            (Number.isFinite(contentLength) && contentLength > 10_000_000));

    if (!toolDetected && !suspiciousKeepAlive && !suspiciousBodyFraming) {
        return [];
    }

    const burstLimit = parseInteger(process.env.WAF_SLOWLORIS_BURST_LIMIT, 8);
    const windowMs = parseInteger(process.env.WAF_SLOWLORIS_WINDOW_MS, 30_000);
    const windowResult = checkSlidingWindow(`ddos-slowloris:${clientIp}`, burstLimit, windowMs);

    if (windowResult.allowed) {
        return [];
    }

    return [
        {
            ruleId: 'ddos-slowloris-001',
            category: 'ddos-rate-limit',
            score: 70,
            value: 'slow-header-drip-pattern',
        },
    ];
}

export function evaluateWafRequest(
    request: NextRequest,
    context: { requestId: string; geoCountry: string }
): WafDecision {
    const mode = parseWafMode();
    if (mode === 'off') {
        return {
            mode,
            action: 'allow',
            statusCode: 200,
            anomalyScore: 0,
            wouldBlock: false,
            reason: 'waf-off',
            matches: [],
        };
    }

    const pathname = request.nextUrl.pathname;
    const userAgent = request.headers.get('user-agent') ?? '';
    const cookieHeader = request.headers.get('cookie') ?? '';
    const authCookie = readAdminSessionCookie(cookieHeader);
    const hasChallengeBypass =
        Boolean(request.headers.get(JS_CHALLENGE_BYPASS_HEADER)) ||
        Boolean(request.headers.get(CAPTCHA_HEADER)) ||
        readCookie(cookieHeader, 'amc_bot_challenge') === 'passed';
    const trustedAdminCmsWrite = isTrustedAdminCmsWrite(request, authCookie);

    const inspectionInput = formatInspectionSource(request, context.requestId);

    const clientIp = getClientIp(request);

    // Check if this is the login endpoint - apply special exemptions
    // Can be disabled with WAF_DISABLE_LOGIN_EXEMPTIONS=true for security testing
    const isLoginEndpoint = pathname === '/api/auth/login' && !parseDisableLoginExemptions();

    // Cloudflare WAF: API rate limiting check - login is already exempted in evaluateCloudflareApiRateLimit
    const cfRateLimitResult = evaluateCloudflareApiRateLimit(pathname, clientIp);
    const cfRateLimited = Boolean(cfRateLimitResult && !cfRateLimitResult.allowed);

    // For login endpoint, skip HTTP flood and slowloris checks - these have their own rate limiting in the login route
    const httpFloodResult = isLoginEndpoint
        ? { matches: [] as WafRuleMatch[], retryAfterSeconds: undefined }
        : evaluateHttpFlood(pathname, clientIp);
    const httpFloodRateLimited = httpFloodResult.matches.length > 0;

    const slowlorisMatches = isLoginEndpoint ? [] : evaluateSlowlorisSignals(request, clientIp);

    // For login endpoint, skip OWASP rules that might false positive on credentials
    // Login has its own input validation and rate limiting
    const matches: WafRuleMatch[] = [
        ...(isLoginEndpoint || trustedAdminCmsWrite
            ? []
            : runRegexRules(inspectionInput, OWASP_RULES)),
        ...(isLoginEndpoint || trustedAdminCmsWrite
            ? []
            : runRegexRules(inspectionInput, PHI_AND_FHIR_RULES)),
        ...(isLoginEndpoint ? [] : runRegexRules(inspectionInput, DDOS_SIGNATURE_RULES)),
        ...(isLoginEndpoint ? [] : runRegexRules(inspectionInput, VIRTUAL_PATCH_RULES)),
        // Cloudflare WAF: SQLi/XSS rules - skip for login, has its own validation
        ...(isLoginEndpoint || trustedAdminCmsWrite
            ? []
            : runRegexRules(inspectionInput, CLOUDFLARE_SQLI_RULES)),
        // CSRF bypass check - already exempted for login in evaluateCsrfBypass
        ...evaluateCsrfBypass(request, authCookie),
        // Bot signals - skip for login as it's a public endpoint
        ...(isLoginEndpoint ? [] : evaluateBotSignals(request, userAgent, hasChallengeBypass)),
        // Session hijack - not applicable for login (no session yet)
        ...(isLoginEndpoint || trustedAdminCmsWrite
            ? []
            : evaluateSessionHijack(request, userAgent, clientIp, authCookie)),
        // Geo-blocking - already exempted for login in evaluateGeoBlocking
        ...evaluateGeoBlocking(pathname, context.geoCountry),
        // Blocked IPs and high-risk countries - always check these for security
        ...evaluateBlockedIps(clientIp),
        ...evaluateHighRiskCountries(context.geoCountry),
        ...httpFloodResult.matches,
        ...slowlorisMatches,
    ];

    const anomalyScore = matches.reduce((sum, match) => sum + match.score, 0);
    const threshold = parseInteger(process.env.WAF_ANOMALY_THRESHOLD, 60);

    const rateLimitResult = evaluateEndpointRateLimit(pathname, clientIp);
    const rateLimited = Boolean(rateLimitResult && !rateLimitResult.allowed);

    const rateLimitSource: WafRateLimitSource | undefined = httpFloodRateLimited
        ? 'http-flood'
        : cfRateLimited
          ? 'cf'
          : rateLimited
            ? 'endpoint'
            : undefined;

    // Cloudflare WAF: Include endpoint, provider, and flood windows
    const effectiveRateLimited = rateLimited || cfRateLimited || httpFloodRateLimited;
    const retryAfterSeconds = Math.max(
        rateLimitResult?.retryAfterSeconds ?? 0,
        cfRateLimitResult?.retryAfterSeconds ?? 0,
        httpFloodResult.retryAfterSeconds ?? 0
    );

    const challengeTriggered = matches.some((match) => match.category === 'bot-management');
    const criticalTriggered = matches.some(
        (match) =>
            match.category === 'virtual-patch' ||
            match.category === 'session-hijack' ||
            match.category === 'owasp-lfi-rfi'
    );

    const shouldBlock = effectiveRateLimited || criticalTriggered || anomalyScore >= threshold;

    if (mode === 'monitor' && shouldBlock) {
        return {
            mode,
            action: 'monitor',
            statusCode: 200,
            anomalyScore,
            wouldBlock: true,
            reason: effectiveRateLimited
                ? 'monitor-rate-limit'
                : challengeTriggered
                  ? 'monitor-challenge'
                  : 'monitor-block',
            matches,
            retryAfterSeconds: retryAfterSeconds > 0 ? retryAfterSeconds : undefined,
            rateLimitSource,
        };
    }

    if (mode === 'enforce' && effectiveRateLimited) {
        return {
            mode,
            action: 'rate_limited',
            statusCode: 429,
            anomalyScore,
            wouldBlock: true,
            reason: httpFloodRateLimited
                ? 'http-flood-rate-limit'
                : cfRateLimited
                  ? 'cf-rate-limit'
                  : 'rate-limit',
            matches,
            retryAfterSeconds: retryAfterSeconds > 0 ? retryAfterSeconds : undefined,
            rateLimitSource,
        };
    }

    if (mode === 'enforce' && challengeTriggered) {
        return {
            mode,
            action: 'challenge',
            statusCode: 403,
            anomalyScore,
            wouldBlock: true,
            reason: 'bot-challenge-required',
            matches,
        };
    }

    if (mode === 'enforce' && shouldBlock) {
        return {
            mode,
            action: 'block',
            statusCode: 403,
            anomalyScore,
            wouldBlock: true,
            reason: 'anomaly-threshold-exceeded',
            matches,
            retryAfterSeconds: retryAfterSeconds > 0 ? retryAfterSeconds : undefined,
        };
    }

    return {
        mode,
        action: 'allow',
        statusCode: 200,
        anomalyScore,
        wouldBlock: false,
        reason: 'allow',
        matches,
    };
}
