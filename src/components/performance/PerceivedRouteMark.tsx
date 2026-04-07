'use client';

import { useEffect } from 'react';
import { markPerceivedRouteStart, markTTFCP } from '@/lib/performance/perceivedTimingMarks';

interface PerceivedRouteMarkProps {
    routeId: string;
    event: 'start' | 'first-skeleton';
}

export default function PerceivedRouteMark({ routeId, event }: PerceivedRouteMarkProps) {
    useEffect(() => {
        if (event === 'start') {
            markPerceivedRouteStart(routeId);
            return;
        }

        markTTFCP(routeId);
    }, [event, routeId]);

    return null;
}
