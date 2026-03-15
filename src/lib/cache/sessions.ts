/**
 * Session caching utilities backed by the distributed cache layer.
 *
 * Stores lightweight session metadata in Redis so that repeated
 * auth-check calls within the same TTL window avoid hitting the
 * database. The session payload MUST NOT contain secrets or PII
 * beyond what is strictly necessary (user ID, role, expiry).
 *
 * On Redis unavailability the caller falls through to its regular
 * database-backed session verification — no user-facing impact.
 */

import { log } from '@/lib/logger';
import { CACHE_PREFIX, CACHE_TTL } from './memory';
import { redisDel, redisGet, redisSet } from './redis';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CachedSession {
    userId: string;
    role: string;
    /** ISO-8601 timestamp of when the JWT / session expires. */
    expiresAt: string;
}

// ---------------------------------------------------------------------------
// Session cache operations
// ---------------------------------------------------------------------------

function sessionKey(sessionId: string): string {
    return `${CACHE_PREFIX.SESSIONS}${sessionId}`;
}

/**
 * Retrieve a cached session. Returns `null` on miss or error.
 */
export async function getSessionFromCache(sessionId: string): Promise<CachedSession | null> {
    try {
        const cached = await redisGet<CachedSession>(sessionKey(sessionId));
        if (!cached) return null;

        // Verify the session hasn't logically expired
        if (new Date(cached.expiresAt) <= new Date()) {
            // Expired — clean up lazily
            void redisDel(sessionKey(sessionId));
            return null;
        }

        return cached;
    } catch (error) {
        log.warn('Session cache read failed', {
            route: 'cache/sessions',
            error,
        });
        return null;
    }
}

/**
 * Store a session in the cache. TTL aligns with the session's
 * remaining lifetime, capped at `CACHE_TTL.SESSIONS`.
 */
export async function setSessionInCache(sessionId: string, session: CachedSession): Promise<void> {
    try {
        const expiresAt = new Date(session.expiresAt);
        const remainingSeconds = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
        const ttl = Math.min(remainingSeconds, CACHE_TTL.SESSIONS);

        if (ttl <= 0) return;

        await redisSet(sessionKey(sessionId), session, ttl);
    } catch (error) {
        log.warn('Session cache write failed', {
            route: 'cache/sessions',
            error,
        });
    }
}

/**
 * Remove a session from the cache (e.g. on logout or invalidation).
 */
export async function removeSessionFromCache(sessionId: string): Promise<void> {
    try {
        await redisDel(sessionKey(sessionId));
    } catch (error) {
        log.warn('Session cache removal failed', {
            route: 'cache/sessions',
            error,
        });
    }
}
