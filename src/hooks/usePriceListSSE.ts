import { useEffect, useRef, useState } from 'react';
import { logger } from '@/lib/client-logger';
import { reportEvent } from '@/lib/observability/reporter';

type PriceListUpdatePayload = {
    revision: number;
    changedAt: string;
    /** Phase 3: FX revision token from the server's current ExchangeRatesSnapshot. */
    fxRevision?: string;
};

type SseStatus = 'connecting' | 'connected' | 'disconnected';

export function usePriceListSSE(options: {
    enabled: boolean;
    onPriceListUpdated: (payload: PriceListUpdatePayload) => void;
}) {
    const { enabled, onPriceListUpdated } = options;
    const [status, setStatus] = useState<SseStatus>('disconnected');
    const [lastRevision, setLastRevision] = useState<number | null>(null);
    const sourceRef = useRef<EventSource | null>(null);
    const onPriceListUpdatedRef = useRef(onPriceListUpdated);
    const reconnectAttemptsRef = useRef(0);
    const reconnectWindowStartRef = useRef<number>(0);
    const connectionStartTimeRef = useRef<number>(0);
    const reconnectTimeoutRef = useRef<number | null>(null);
    const consecutiveErrorsRef = useRef(0);

    useEffect(() => {
        onPriceListUpdatedRef.current = onPriceListUpdated;
    }, [onPriceListUpdated]);

    useEffect(() => {
        if (!enabled || typeof window === 'undefined' || typeof EventSource === 'undefined') {
            return;
        }

        let cancelled = false;

        const closeSource = () => {
            sourceRef.current?.close();
            sourceRef.current = null;
            setStatus('disconnected');
        };

        const clearReconnectTimeout = () => {
            if (reconnectTimeoutRef.current !== null) {
                window.clearTimeout(reconnectTimeoutRef.current);
                reconnectTimeoutRef.current = null;
            }
        };

        const emitReconnectLoopTelemetryIfNeeded = (now: number) => {
            const windowStart = reconnectWindowStartRef.current;
            if (!windowStart || now - windowStart > 60_000) {
                reconnectWindowStartRef.current = now;
                reconnectAttemptsRef.current = 1;
                return;
            }

            reconnectAttemptsRef.current += 1;
            if (reconnectAttemptsRef.current >= 5) {
                reportEvent('sse_reconnect_loop', {
                    endpoint: '/api/procedures/price-list/updates',
                    reconnectAttempts: reconnectAttemptsRef.current,
                    visibilityState: document.visibilityState,
                    sinceWindowStartMs: now - reconnectWindowStartRef.current,
                });
            }
        };

        const computeBackoffMs = () => {
            const attempt = Math.min(consecutiveErrorsRef.current, 6);
            const base = Math.min(1500 * 2 ** attempt, 15000);
            const jitter = Math.floor(Math.random() * 400);
            return base + jitter;
        };

        const scheduleReconnect = (reason: 'initial' | 'error' | 'visibility') => {
            clearReconnectTimeout();

            if (cancelled || document.visibilityState === 'hidden') {
                return;
            }

            const delay = reason === 'initial' ? 120 : computeBackoffMs();
            reconnectTimeoutRef.current = window.setTimeout(() => {
                reconnectTimeoutRef.current = null;
                openSource();
            }, delay);
        };

        const openSource = () => {
            if (cancelled || document.visibilityState === 'hidden' || sourceRef.current) {
                return;
            }

            connectionStartTimeRef.current = Date.now();
            setStatus('connecting');
            const source = new EventSource('/api/procedures/price-list/updates');
            sourceRef.current = source;

            source.addEventListener('connected', (event) => {
                try {
                    const parsed = JSON.parse(
                        (event as MessageEvent).data
                    ) as PriceListUpdatePayload;
                    setLastRevision(parsed.revision);
                } catch {
                    // noop
                }
                consecutiveErrorsRef.current = 0;
                setStatus('connected');
                reportEvent('sse_connected', {
                    endpoint: '/api/procedures/price-list/updates',
                    connectLatencyMs: Math.max(0, Date.now() - connectionStartTimeRef.current),
                });
            });

            source.addEventListener('price-list-updated', (event) => {
                try {
                    const parsed = JSON.parse(
                        (event as MessageEvent).data
                    ) as PriceListUpdatePayload;
                    setLastRevision(parsed.revision);
                    onPriceListUpdatedRef.current(parsed);
                } catch (error) {
                    logger.warn('Failed to parse price list SSE payload', { error });
                }
            });

            source.onerror = () => {
                const now = Date.now();
                const backoffMs = computeBackoffMs();
                consecutiveErrorsRef.current += 1;
                setStatus('disconnected');
                closeSource();
                emitReconnectLoopTelemetryIfNeeded(now);
                reportEvent('sse_error', {
                    endpoint: '/api/procedures/price-list/updates',
                    consecutiveErrors: consecutiveErrorsRef.current,
                    visibilityState: document.visibilityState,
                    nextReconnectBackoffMs: backoffMs,
                });
                scheduleReconnect('error');
            };
        };

        const cancelScheduledOpen = () => {
            clearReconnectTimeout();
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                cancelScheduledOpen();
                closeSource();
                return;
            }

            scheduleReconnect('visibility');
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        scheduleReconnect('initial');

        return () => {
            cancelled = true;
            cancelScheduledOpen();
            clearReconnectTimeout();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            closeSource();
        };
    }, [enabled]);

    return { status, lastRevision };
}

export default usePriceListSSE;
