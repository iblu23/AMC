'use client';

import { useMemo, useState } from 'react';
import type { Event, RootCause } from '@/lib/observability/correlation';
import {
    getCacheMetrics,
    getGPUStats,
    getSlowSpans,
    getTransitionMetrics,
    getTraceTimeline,
    getVitalsStatus,
    getWorstComponents,
} from '@/lib/observability/selectors';
import { useCorrelation } from '@/hooks/useCorrelation';
import { useObservabilityData } from '@/hooks/useObservabilityData';
import { OverviewHeader } from './OverviewHeader';
import { MetricsSummary } from './MetricsSummary';
import { Timeline } from './Timeline';
import { DrilldownPanel } from './DrilldownPanel';
import { RootCausePanel } from './RootCausePanel';
import { CiGateStatusCard } from './CiGateStatusCard';

export default function ObservabilityOverviewDashboard() {
    const { events, baseline, live, setLive, session } = useObservabilityData();

    const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
    const [selectedCause, setSelectedCause] = useState<RootCause | null>(null);
    const [selectedRange, setSelectedRange] = useState<{ start: number; end: number } | null>(null);

    const rangedEvents = useMemo(() => {
        if (!selectedRange) return events;
        return events.filter((event) => {
            const perfTime = Number(event.metadata?.perfTime ?? event.timestamp);
            return perfTime >= selectedRange.start && perfTime <= selectedRange.end;
        });
    }, [events, selectedRange]);

    const { graph, rootCauses } = useCorrelation(rangedEvents);

    const selectedEvent = useMemo(
        () => rangedEvents.find((event) => event.id === selectedEventId) || null,
        [rangedEvents, selectedEventId]
    );

    const highlightedIds = useMemo(() => {
        const set = new Set<string>();

        if (selectedEventId) {
            set.add(selectedEventId);
            graph.edges.forEach((edge) => {
                if (edge.source === selectedEventId || edge.target === selectedEventId) {
                    set.add(edge.source);
                    set.add(edge.target);
                }
            });
        }

        if (selectedCause) {
            selectedCause.relatedEventIds.forEach((id) => set.add(id));
        }

        return set;
    }, [graph.edges, selectedCause, selectedEventId]);

    const worstComponent = useMemo(
        () => getWorstComponents(rangedEvents)[0] || null,
        [rangedEvents]
    );

    const slowestApi = useMemo(() => {
        const timeline = getTraceTimeline(rangedEvents);
        const apiSpans = timeline.filter((event) => String(event.metadata?.span_kind) === 'api');
        const top = apiSpans.sort((a, b) => Number(b.duration ?? 0) - Number(a.duration ?? 0))[0];
        return top
            ? {
                  name: top.name,
                  duration: Number(top.duration ?? 0),
              }
            : null;
    }, [rangedEvents]);

    const gpuStats = useMemo(() => getGPUStats(rangedEvents), [rangedEvents]);
    const cacheMetrics = useMemo(() => getCacheMetrics(rangedEvents), [rangedEvents]);
    const transitionMetrics = useMemo(() => getTransitionMetrics(rangedEvents), [rangedEvents]);

    const vitals = useMemo(() => {
        if (!baseline) {
            const empty = { value: 0, baselineP75: 0, delta: 0, regression: false };
            return {
                LCP: empty,
                INP: empty,
                CLS: { ...empty },
                FCP: { ...empty },
                TTFB: { ...empty },
            };
        }
        return getVitalsStatus(rangedEvents, baseline);
    }, [baseline, rangedEvents]);

    const causes = useMemo(() => {
        const slowSpans = getSlowSpans(rangedEvents);
        if (slowSpans.length === 0) return rootCauses;

        const slowSpanCauseIds = new Set(
            rootCauses.filter((cause) => cause.type === 'slow-span').map((cause) => cause.id)
        );
        const injected: RootCause[] = slowSpans
            .filter((span) => !slowSpanCauseIds.has(`slow-span:${span.id}`))
            .slice(0, 5)
            .map((span) => ({
                id: `slow-span:${span.id}`,
                type: 'slow-span',
                severity: Number(span.duration ?? 0) > 500 ? 'high' : 'medium',
                title: 'Slow Span',
                description: `${span.name} took ${Math.round(Number(span.duration ?? 0))}ms`,
                relatedEventIds: [span.id],
            }));

        return [...rootCauses, ...injected];
    }, [rangedEvents, rootCauses]);

    return (
        <main className="space-y-6 p-4 md:p-6" aria-label="Unified observability overview">
            <OverviewHeader
                totalEvents={rangedEvents.length}
                live={live}
                onToggleLive={() => setLive(!live)}
                session={session}
            />

            <MetricsSummary
                vitals={vitals}
                worstComponent={worstComponent}
                slowestApi={slowestApi}
                gpu={gpuStats}
                cacheMetrics={cacheMetrics}
                transitionMetrics={transitionMetrics}
            />

            <CiGateStatusCard />

            <Timeline
                events={rangedEvents}
                highlightedIds={highlightedIds}
                selectedEventId={selectedEventId}
                onSelectEvent={(eventId) => {
                    setSelectedEventId(eventId);
                    setSelectedCause(null);
                }}
                selectedRange={selectedRange}
                onSelectRange={setSelectedRange}
            />

            <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <DrilldownPanel selectedEvent={selectedEvent as Event | null} graph={graph} />
                <RootCausePanel
                    causes={causes}
                    onSelectCause={(cause) => {
                        setSelectedCause(cause);
                        setSelectedEventId(cause.relatedEventIds[0] || null);
                    }}
                />
            </section>
        </main>
    );
}
