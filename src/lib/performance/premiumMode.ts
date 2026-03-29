import type { PerformanceSnapshot } from './PerformanceContext';
import type { QualityMode } from './PerformanceOrchestrator';

const PREMIUM_COOKIE_NAME = 'amc_perf_premium';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

interface PremiumCookieState {
    visitCount: number;
    lastSeenAt: number;
    lastMode: QualityMode;
}

function parseCookieState(raw: string | null): PremiumCookieState | null {
    if (!raw) return null;
    const parts = raw.split('.');
    if (parts.length !== 3) return null;

    const visitCount = Number(parts[0]);
    const lastSeenAt = Number(parts[1]);
    const lastMode = parts[2] as QualityMode;

    if (!Number.isFinite(visitCount) || !Number.isFinite(lastSeenAt)) {
        return null;
    }

    if (!['premium', 'balanced', 'efficient', 'survival'].includes(lastMode)) {
        return null;
    }

    return {
        visitCount: Math.max(1, Math.min(visitCount, 99)),
        lastSeenAt,
        lastMode,
    };
}

function readCookie(name: string): string | null {
    if (typeof document === 'undefined') return null;

    const cookies = document.cookie ? document.cookie.split('; ') : [];
    for (const cookie of cookies) {
        const separator = cookie.indexOf('=');
        if (separator === -1) continue;
        const key = cookie.slice(0, separator);
        if (key !== name) continue;
        return decodeURIComponent(cookie.slice(separator + 1));
    }

    return null;
}

function writePremiumCookie(state: PremiumCookieState): void {
    if (typeof document === 'undefined') return;

    const encoded = encodeURIComponent(`${state.visitCount}.${state.lastSeenAt}.${state.lastMode}`);
    document.cookie = `${PREMIUM_COOKIE_NAME}=${encoded}; Max-Age=${COOKIE_MAX_AGE_SECONDS}; Path=/; SameSite=Lax`;
}

export function getPremiumCookieState(): PremiumCookieState | null {
    return parseCookieState(readCookie(PREMIUM_COOKIE_NAME));
}

export function updatePremiumCookie(mode: QualityMode): PremiumCookieState {
    const previous = getPremiumCookieState();
    const next: PremiumCookieState = {
        visitCount: Math.min((previous?.visitCount ?? 0) + 1, 99),
        lastSeenAt: Date.now(),
        lastMode: mode,
    };

    writePremiumCookie(next);
    return next;
}

export function getPremiumModeHint(snapshot: PerformanceSnapshot): QualityMode | null {
    const state = getPremiumCookieState();
    if (!state) return null;

    const highEndDevice =
        snapshot.hardwareTier === 'high' &&
        snapshot.network.effectiveType === '4g' &&
        !snapshot.reducedMotion &&
        !snapshot.lowPowerMode;

    const repeatVisitor = state.visitCount >= 2;
    const recentlySeen = Date.now() - state.lastSeenAt <= 1000 * 60 * 60 * 24 * 14;

    if (highEndDevice && repeatVisitor && recentlySeen) {
        return state.lastMode === 'premium' ? 'premium' : 'balanced';
    }

    return null;
}
