import { useEffect, useRef, useState } from 'react';
import { logger } from '@/lib/client-logger';

type PriceListUpdatePayload = {
    revision: number;
    changedAt: string;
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

    useEffect(() => {
        onPriceListUpdatedRef.current = onPriceListUpdated;
    }, [onPriceListUpdated]);

    useEffect(() => {
        if (!enabled || typeof window === 'undefined' || typeof EventSource === 'undefined') {
            return;
        }

        let idleId: number | null = null;
        let fallbackTimerId: ReturnType<typeof setTimeout> | null = null;
        let cancelled = false;

        const closeSource = () => {
            sourceRef.current?.close();
            sourceRef.current = null;
            setStatus('disconnected');
        };

        const openSource = () => {
            if (cancelled || document.visibilityState === 'hidden' || sourceRef.current) {
                return;
            }

            setStatus('connecting');
            const source = new EventSource('/api/procedures/price-list/updates');
            sourceRef.current = source;

            source.addEventListener('connected', (event) => {
                try {
                    const parsed = JSON.parse((event as MessageEvent).data) as PriceListUpdatePayload;
                    setLastRevision(parsed.revision);
                } catch {
                    // noop
                }
                setStatus('connected');
            });

            source.addEventListener('price-list-updated', (event) => {
                try {
                    const parsed = JSON.parse((event as MessageEvent).data) as PriceListUpdatePayload;
                    setLastRevision(parsed.revision);
                    onPriceListUpdatedRef.current(parsed);
                } catch (error) {
                    logger.warn('Failed to parse price list SSE payload', { error });
                }
            });

            source.onerror = () => {
                setStatus('disconnected');
            };
        };

        const cancelScheduledOpen = () => {
            if (idleId !== null && 'cancelIdleCallback' in window) {
                window.cancelIdleCallback(idleId);
                idleId = null;
            }
            if (fallbackTimerId !== null) {
                globalThis.clearTimeout(fallbackTimerId);
                fallbackTimerId = null;
            }
        };

        const scheduleOpen = () => {
            cancelScheduledOpen();
            if (document.visibilityState === 'hidden') {
                return;
            }

            if ('requestIdleCallback' in window) {
                idleId = window.requestIdleCallback(openSource, { timeout: 2500 });
            } else {
                fallbackTimerId = globalThis.setTimeout(openSource, 1800);
            }
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                cancelScheduledOpen();
                closeSource();
                return;
            }

            scheduleOpen();
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        scheduleOpen();

        return () => {
            cancelled = true;
            cancelScheduledOpen();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            closeSource();
        };
    }, [enabled]);

    return { status, lastRevision };
}

export default usePriceListSSE;
