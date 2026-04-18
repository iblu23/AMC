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

        return () => {
            source.close();
            sourceRef.current = null;
            setStatus('disconnected');
        };
    }, [enabled]);

    return { status, lastRevision };
}

export default usePriceListSSE;
