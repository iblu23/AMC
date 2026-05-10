'use client';

import { Profiler, useCallback, useEffect, type ReactNode } from 'react';
import { initializeObservability } from '../../../lib/observability/init';
import { setupClientHttpSignals, setupClientRuntimeSignals } from '@/lib/observability/integration';
import { ObservabilityProvider, pushMetric } from '../../../lib/observability/store';

const ENABLE_REACT_PROFILER =
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PUBLIC_ENABLE_REACT_PROFILER === 'true';

export function ObservabilityBootstrap({ children }: { children: ReactNode }) {
    useEffect(() => {
        initializeObservability();
        setupClientHttpSignals();
        setupClientRuntimeSignals();
    }, []);

    const onRender = useCallback(
        (
            id: string,
            phase: 'mount' | 'update' | 'nested-update',
            actualDuration: number,
            baseDuration: number,
            startTime: number,
            commitTime: number
        ) => {
            const slow = actualDuration > 16;

            pushMetric('react_performance', {
                component: id,
                phase,
                actual_duration_ms: Number(actualDuration.toFixed(3)),
                base_duration_ms: Number(baseDuration.toFixed(3)),
                start_time_ms: Number(startTime.toFixed(3)),
                commit_time_ms: Number(commitTime.toFixed(3)),
                render_reason: slow ? 'slow-render' : phase,
                props_diff_summary: 'not-captured',
            });
        },
        []
    );

    return (
        <ObservabilityProvider>
            {ENABLE_REACT_PROFILER ? (
                <Profiler id="AppRoot" onRender={onRender}>
                    {children}
                </Profiler>
            ) : (
                children
            )}
        </ObservabilityProvider>
    );
}
