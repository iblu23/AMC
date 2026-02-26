import { QueryClient } from '@tanstack/react-query';

/**
 * Named stale-time presets — use these as `staleTime` in individual queries:
 *   queryClient.fetchQuery({ queryKey, queryFn, staleTime: STALE.session })
 *
 * session   → user profile / auth — valid for the entire browser session
 * content   → CMS content (news, procedures) — 10 min before background refetch
 * realtime  → bookings / availability — always fresh
 */
export const STALE = {
    /** 30 min — user profile, locale preferences, feature flags */
    session: 1000 * 60 * 30,
    /** 10 min — CMS content that rarely changes */
    content: 1000 * 60 * 10,
    /** 2 min — patient lists, admin tables */
    list: 1000 * 60 * 2,
    /** 0 — bookings, availability slots, always re-fetch */
    realtime: 0,
} as const;

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // Data is considered fresh for 5 min by default — avoids redundant
            // network calls when navigating back to a page within a session.
            staleTime: 1000 * 60 * 5,
            // Keep unused cache entries for 30 min so back-navigation is instant.
            gcTime: 1000 * 60 * 30,
            // Fail fast on first retry (300 ms), then back off — never wait > 8 s.
            retry: 2,
            retryDelay: (attemptIndex) => Math.min(300 * 2 ** attemptIndex, 8000),
            refetchOnWindowFocus: false,
            refetchOnReconnect: true,
            // Return cached data immediately while re-fetching in the background
            // (stale-while-revalidate behaviour).
            placeholderData: (previousData: unknown) => previousData,
        },
        mutations: {
            retry: 1,
        },
    },
});
