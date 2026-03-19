/**
 * Server-side device and network classification from request headers.
 *
 * Runs in Edge Runtime (middleware) and Node (Server Components / API routes).
 * Does NOT use any browser APIs — relies solely on HTTP headers + User-Agent.
 */

// ── Types ──────────────────────────────────────────────────────────────────

export type DeviceTier = 'high' | 'mid' | 'low';
export type NetworkSpeed = 'fast' | 'medium' | 'slow';

export interface EdgeSignals {
    deviceTier: DeviceTier;
    networkSpeed: NetworkSpeed;
    isMobile: boolean;
    isBot: boolean;
}

// ── Patterns ───────────────────────────────────────────────────────────────

const BOT_PATTERN =
    /bot|crawler|spider|googlebot|bingbot|yandexbot|slurp|duckduckbot|facebookexternalhit|twitterbot|linkedinbot|lighthouse/i;

const MOBILE_PATTERN = /Mobile|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini|webOS/i;

const TABLET_PATTERN = /iPad|Android(?!.*Mobile)|Tablet/i;

const LOW_END_MOBILE_PATTERN = /SAMSUNG-GT|Nokia|HUAWEI Y|Redmi 4|Redmi 5|Moto E|LG-K|ALCATEL|ZTE/i;

const HIGH_END_MOBILE_PATTERN =
    /iPhone1[2-9]|iPhone[2-9]\d|Pixel [6-9]|Pixel \d{2}|SM-S9|SM-S2[3-9]|SM-G99/i;

// ── Helpers ────────────────────────────────────────────────────────────────

function classifyDeviceFromUA(ua: string): DeviceTier {
    if (BOT_PATTERN.test(ua)) return 'mid';

    if (HIGH_END_MOBILE_PATTERN.test(ua)) return 'high';
    if (LOW_END_MOBILE_PATTERN.test(ua)) return 'low';

    const isMobile = MOBILE_PATTERN.test(ua);
    const isTablet = TABLET_PATTERN.test(ua);

    if (!isMobile && !isTablet) return 'high'; // desktop
    if (isTablet) return 'mid';
    return 'mid'; // unknown mobile → safe default
}

function classifyNetworkFromHeaders(headers: Headers): NetworkSpeed {
    // Downlink header (Mbps) — part of Client Hints
    const downlink = headers.get('downlink');
    if (downlink) {
        const mbps = parseFloat(downlink);
        if (!Number.isNaN(mbps)) {
            if (mbps >= 5) return 'fast';
            if (mbps >= 1) return 'medium';
            return 'slow';
        }
    }

    // ECT (Effective Connection Type) — part of Client Hints
    const ect = headers.get('ect');
    if (ect) {
        if (ect === '4g') return 'fast';
        if (ect === '3g') return 'medium';
        return 'slow'; // 2g, slow-2g
    }

    // Save-Data header
    const saveData = headers.get('save-data');
    if (saveData === 'on') return 'slow';

    // RTT header (ms)
    const rtt = headers.get('rtt');
    if (rtt) {
        const ms = parseInt(rtt, 10);
        if (!Number.isNaN(ms)) {
            if (ms <= 100) return 'fast';
            if (ms <= 300) return 'medium';
            return 'slow';
        }
    }

    return 'fast'; // optimistic default for desktop / unknown
}

// ── Public API ─────────────────────────────────────────────────────────────

/**
 * Classify device tier and network speed from raw request headers.
 *
 * Designed for middleware / edge — minimal overhead, zero allocations
 * beyond the result object.
 */
export function detectEdgeSignals(requestHeaders: Headers): EdgeSignals {
    const ua = requestHeaders.get('user-agent') ?? '';

    const isMobile = MOBILE_PATTERN.test(ua);
    const isBot = BOT_PATTERN.test(ua);

    // Sec-CH-UA-Mobile Client Hint overrides UA sniffing when available
    const chMobile = requestHeaders.get('sec-ch-ua-mobile');
    const mobileFromHint = chMobile === '?1' ? true : chMobile === '?0' ? false : null;

    // Device-Memory Client Hint (GB) — best signal for tier
    const deviceMemory = requestHeaders.get('device-memory');
    let deviceTier: DeviceTier;

    if (deviceMemory) {
        const memGB = parseFloat(deviceMemory);
        if (!Number.isNaN(memGB)) {
            if (memGB >= 8) deviceTier = 'high';
            else if (memGB >= 4) deviceTier = 'mid';
            else deviceTier = 'low';
        } else {
            deviceTier = classifyDeviceFromUA(ua);
        }
    } else {
        deviceTier = classifyDeviceFromUA(ua);
    }

    const networkSpeed = classifyNetworkFromHeaders(requestHeaders);

    return {
        deviceTier,
        networkSpeed,
        isMobile: mobileFromHint ?? isMobile,
        isBot,
    };
}

// ── Header names (shared constant) ────────────────────────────────────────

export const EDGE_HEADER_DEVICE_TIER = 'x-device-tier';
export const EDGE_HEADER_NETWORK_SPEED = 'x-network-speed';
