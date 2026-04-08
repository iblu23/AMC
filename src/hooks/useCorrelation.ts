'use client';

import { useMemo } from 'react';
import {
    buildCorrelationGraph,
    findRootCauses,
    type CorrelationGraph,
    type Event,
    type RootCause,
} from '@/lib/observability/correlation';

export function useCorrelation(events: Event[]): {
    graph: CorrelationGraph;
    rootCauses: RootCause[];
} {
    const graph = useMemo(() => buildCorrelationGraph(events), [events]);
    const rootCauses = useMemo(() => findRootCauses(graph), [graph]);

    return {
        graph,
        rootCauses,
    };
}
