/* global __ENV */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const BASE_URL = (__ENV.LOAD_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const AUTH_BEARER_TOKEN = __ENV.AUTH_BEARER_TOKEN || '';
const ADMIN_BEARER_TOKEN = __ENV.ADMIN_BEARER_TOKEN || '';
const AUTH_READ_PATH = __ENV.AUTH_READ_PATH || '/api/admin/seo-command-center/core-web-vitals';
const ADMIN_READ_PATH = __ENV.ADMIN_READ_PATH || '/api/admin/seo-command-center/core-web-vitals';
const DURATION = __ENV.LOAD_DURATION || '5m';

const rateLimited = new Rate('rate_limited_ratio');
const wafRateLimited = new Rate('waf_rate_limited_ratio');
const middlewareRateLimited = new Rate('middleware_rate_limited_ratio');
const sseProbeFailures = new Rate('sse_probe_failures');
const wafThrottleHeaderSeen = new Counter('waf_throttle_header_seen');
const readyUnavailable = new Rate('ready_unavailable_ratio');
const dbAcquireP95 = new Trend('db_acquisition_p95_ms', true);
const dbAcquireP99 = new Trend('db_acquisition_p99_ms', true);
const dbPoolWaiting = new Trend('db_pool_waiting_count', true);
const dbPoolUtilization = new Trend('db_pool_utilization_pct', true);
const limiterFallbackCount = new Trend('distributed_limiter_fallback_count', true);

function authHeaders(token) {
    return token
        ? {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
          }
        : { Accept: 'application/json' };
}

function jitter(minMs, maxMs) {
    const delta = maxMs - minMs;
    return (minMs + Math.random() * delta) / 1000;
}

function recordRateLimitSignals(response) {
    const is429 = response.status === 429;
    rateLimited.add(is429);
    if (!is429) return;

    const layer = (response.headers['X-RateLimit-Layer'] || '').toLowerCase();
    if (layer === 'waf') {
        wafRateLimited.add(true);
        wafThrottleHeaderSeen.add(1);
    } else if (layer === 'middleware') {
        middlewareRateLimited.add(true);
    }
}

function safeGet(path, params = {}, validStatuses = [200]) {
    const response = http.get(`${BASE_URL}${path}`, params);
    recordRateLimitSignals(response);
    check(response, {
        [`${path} status valid`]: (res) => validStatuses.includes(res.status),
    });
    return response;
}

function requestImageHeavyFlow() {
    safeGet('/pl/zespol', { tags: { route_group: 'image_heavy', flow: 'staff_page' } }, [200, 304]);
    safeGet('/images/logo/logo.webp', { tags: { route_group: 'image_heavy', flow: 'asset' } }, [
        200,
        304,
    ]);
}

export const options = {
    discardResponseBodies: false,
    scenarios: {
        anonymousVisitor: {
            executor: 'constant-arrival-rate',
            exec: 'anonymousVisitor',
            rate: Number(__ENV.SCENARIO_RATE_ANON || '2'),
            timeUnit: '1s',
            duration: DURATION,
            preAllocatedVUs: Number(__ENV.SCENARIO_VUS_ANON || '20'),
            maxVUs: Number(__ENV.SCENARIO_MAX_VUS_ANON || '40'),
        },
        browsingPatient: {
            executor: 'constant-arrival-rate',
            exec: 'browsingPatient',
            rate: Number(__ENV.SCENARIO_RATE_BROWSING || '2'),
            timeUnit: '1s',
            duration: DURATION,
            preAllocatedVUs: Number(__ENV.SCENARIO_VUS_BROWSING || '20'),
            maxVUs: Number(__ENV.SCENARIO_MAX_VUS_BROWSING || '40'),
        },
        returningPatient: {
            executor: 'constant-arrival-rate',
            exec: 'returningPatient',
            rate: Number(__ENV.SCENARIO_RATE_RETURNING || '1'),
            timeUnit: '1s',
            duration: DURATION,
            preAllocatedVUs: Number(__ENV.SCENARIO_VUS_RETURNING || '10'),
            maxVUs: Number(__ENV.SCENARIO_MAX_VUS_RETURNING || '20'),
        },
        adminStaffUsage: {
            executor: 'constant-arrival-rate',
            exec: 'adminStaffUsage',
            rate: Number(__ENV.SCENARIO_RATE_ADMIN || '0.3'),
            timeUnit: '1s',
            duration: DURATION,
            preAllocatedVUs: Number(__ENV.SCENARIO_VUS_ADMIN || '5'),
            maxVUs: Number(__ENV.SCENARIO_MAX_VUS_ADMIN || '10'),
        },
        sseHeavyPriceList: {
            executor: 'constant-arrival-rate',
            exec: 'sseHeavyPriceList',
            rate: Number(__ENV.SCENARIO_RATE_SSE || '1'),
            timeUnit: '1s',
            duration: DURATION,
            preAllocatedVUs: Number(__ENV.SCENARIO_VUS_SSE || '10'),
            maxVUs: Number(__ENV.SCENARIO_MAX_VUS_SSE || '20'),
        },
        healthReadinessProbe: {
            executor: 'constant-arrival-rate',
            exec: 'healthReadinessProbe',
            rate: Number(__ENV.SCENARIO_RATE_HEALTH || '0.25'),
            timeUnit: '1s',
            duration: DURATION,
            preAllocatedVUs: 2,
            maxVUs: 4,
        },
    },
    thresholds: {
        http_req_failed: ['rate<0.03'],
        http_req_duration: ['p(95)<900', 'p(99)<1800'],
        rate_limited_ratio: ['rate<0.02'],
        waf_rate_limited_ratio: ['rate<0.01'],
        sse_probe_failures: ['rate<0.02'],
        ready_unavailable_ratio: ['rate<0.02'],
        db_acquisition_p95_ms: ['p(95)<350'],
        db_pool_waiting_count: ['p(95)<3'],
    },
};

export function anonymousVisitor() {
    safeGet('/pl', { tags: { route_group: 'document', persona: 'anonymous' } }, [200, 304]);
    safeGet('/api/news', { tags: { route_group: 'api_read', persona: 'anonymous' } }, [200, 304]);
    sleep(jitter(1200, 4000));
}

export function browsingPatient() {
    safeGet('/pl/cennik', { tags: { route_group: 'document', persona: 'browsing' } }, [200, 304]);
    safeGet(
        '/api/procedures/price-list?currency=PLN&lang=pl',
        { tags: { route_group: 'api_read', persona: 'browsing' } },
        [200, 304]
    );
    requestImageHeavyFlow();
    sleep(jitter(1500, 5000));
}

export function returningPatient() {
    safeGet('/pl/cennik?currency=EUR', { tags: { route_group: 'document', persona: 'returning' } }, [
        200,
        304,
    ]);
    safeGet(
        '/api/procedures/price-list?currency=EUR&lang=en',
        { tags: { route_group: 'api_read', persona: 'returning' } },
        [200, 304]
    );
    safeGet(
        AUTH_READ_PATH,
        {
            headers: authHeaders(AUTH_BEARER_TOKEN),
            tags: { route_group: 'auth_read', persona: 'returning' },
        },
        [200, 401, 403]
    );
    sleep(jitter(1800, 6000));
}

export function adminStaffUsage() {
    safeGet('/pl/admin', { tags: { route_group: 'document', persona: 'admin' } }, [200, 302, 307]);
    safeGet(
        ADMIN_READ_PATH,
        {
            headers: authHeaders(ADMIN_BEARER_TOKEN),
            tags: { route_group: 'admin_read', persona: 'admin' },
        },
        [200, 401, 403]
    );
    sleep(jitter(2200, 7000));
}

export function sseHeavyPriceList() {
    const response = safeGet(
        '/api/procedures/price-list/updates?probe=1',
        {
            headers: { Accept: 'text/event-stream' },
            tags: { route_group: 'sse_probe', persona: 'sse_heavy' },
            timeout: '8s',
        },
        [200]
    );

    const body = response.body || '';
    const hasConnected = body.includes('event: connected');
    const hasRetry = body.includes('retry: 3000');
    const hasProbeComplete = body.includes('event: probe-complete');

    const ok = check(response, {
        'sse probe emits connected event': () => hasConnected,
        'sse probe advertises reconnect retry': () => hasRetry,
        'sse probe closes cleanly': () => hasProbeComplete,
    });
    sseProbeFailures.add(!ok);
    sleep(jitter(1200, 4500));
}

export function healthReadinessProbe() {
    const response = safeGet(
        '/api/health/ready',
        { tags: { route_group: 'health', persona: 'ops_probe' } },
        [200, 503]
    );

    const json = response.json();
    const ready = json && json.ready === true;
    readyUnavailable.add(!ready);

    const checksBlock = json && json.checks ? json.checks : null;
    if (!checksBlock) {
        sleep(jitter(2200, 4000));
        return;
    }

    const poolDetails = checksBlock.pool && checksBlock.pool.details ? checksBlock.pool.details : null;
    if (poolDetails) {
        dbPoolWaiting.add(Number(poolDetails.waiting || 0));
        dbPoolUtilization.add(Number(poolDetails.utilizationPct || 0));
    }

    const acquisitionDetails =
        checksBlock.connectionAcquisition && checksBlock.connectionAcquisition.details
            ? checksBlock.connectionAcquisition.details
            : null;
    if (acquisitionDetails) {
        dbAcquireP95.add(Number(acquisitionDetails.p95Ms || 0));
        dbAcquireP99.add(Number(acquisitionDetails.p99Ms || 0));
    }

    const limiterDetails =
        checksBlock.distributedRateLimit && checksBlock.distributedRateLimit.details
            ? checksBlock.distributedRateLimit.details
            : null;
    if (limiterDetails) {
        limiterFallbackCount.add(Number(limiterDetails.errorFallbackCount || 0));
    }

    sleep(jitter(2200, 4000));
}

export function handleSummary(data) {
    return {
        stdout: `\nPhase E mixed-traffic load completed.\nBase URL: ${BASE_URL}\nhttp_req_duration p95: ${data.metrics.http_req_duration.values['p(95)']} ms\nhttp_req_duration p99: ${data.metrics.http_req_duration.values['p(99)']} ms\n429 ratio: ${data.metrics.rate_limited_ratio.values.rate}\n`,
        'phase-e-k6-summary.json': JSON.stringify(data, null, 2),
    };
}
