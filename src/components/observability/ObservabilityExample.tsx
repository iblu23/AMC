'use client';

import { useEffect } from 'react';
import { pushMetric, startSpan, endSpan } from '../../../lib/observability/init';

export function ObservabilityExample() {
    useEffect(() => {
        const spanId = startSpan('example.component.mount');

        pushMetric('react_performance', {
            component: 'ObservabilityExample',
            phase: 'mount',
            actual_duration_ms: 0,
        });

        pushMetric('asset', {
            name: 'hero-image',
            asset_type: 'image',
            cache_status: 'unknown',
        });

        endSpan();

        return () => {
            if (spanId) {
                pushMetric('trace', {
                    name: 'example.component.unmount',
                    span_id: spanId,
                    start_time: Date.now(),
                    end_time: Date.now(),
                    duration_ms: 0,
                    status: 'ok',
                    provider: 'internal',
                });
            }
        };
    }, []);

    return null;
}
