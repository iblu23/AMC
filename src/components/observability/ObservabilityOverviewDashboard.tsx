'use client';

import { useCallback, useMemo, useState } from 'react';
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
import { AiSummaryCard, type ObservabilityAiReport } from './AiSummaryCard';

interface AiSummaryState {
    loading: boolean;
    error: string | null;
    report: ObservabilityAiReport | null;
    generatedAt: string | null;
}

function toIsoDate(timestamp: number): string {
    return new Date(timestamp).toISOString().split('T')[0];
}

function buildObservabilityReportText(
    startDate: string,
    endDate: string,
    report: ObservabilityAiReport
): string {
    return [
        `Observability executive brief (${startDate} - ${endDate})`,
        '',
        `Summary: ${report.summary}`,
        '',
        'Key findings:',
        ...report.keyFindings.map((item) => `- ${item}`),
        '',
        'Risk areas:',
        ...report.riskAreas.map((item) => `- ${item}`),
        '',
        'Recommendations:',
        ...report.recommendations.map((item) => `- ${item}`),
        '',
        'Action plan:',
        ...report.actionPlan.map((item) => `- ${item}`),
    ].join('\n');
}

export default function ObservabilityOverviewDashboard() {
    const { events, baseline, live, setLive, session } = useObservabilityData();

    const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
    const [selectedCause, setSelectedCause] = useState<RootCause | null>(null);
    const [selectedRange, setSelectedRange] = useState<{ start: number; end: number } | null>(null);
    const [aiSummaryState, setAiSummaryState] = useState<AiSummaryState>({
        loading: false,
        error: null,
        report: null,
        generatedAt: null,
    });

    const rangedEvents = useMemo(() => {
        if (!selectedRange) return events;
        return events.filter((event: Event) => {
            const perfTime = Number(event.metadata?.perfTime ?? event.timestamp);
            return perfTime >= selectedRange.start && perfTime <= selectedRange.end;
        });
    }, [events, selectedRange]);

    const { graph, rootCauses } = useCorrelation(rangedEvents);

    const selectedEvent = useMemo(
        () => rangedEvents.find((event: Event) => event.id === selectedEventId) || null,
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

    const selectedPeriod = useMemo(() => {
        if (rangedEvents.length === 0) {
            const now = Date.now();
            const iso = toIsoDate(now);
            return {
                startDate: iso,
                endDate: iso,
                label: `${new Date(now).toLocaleString()} - ${new Date(now).toLocaleString()}`,
            };
        }

        const timestamps = rangedEvents.map((event: Event) => Number(event.timestamp));
        const minTs = Math.min(...timestamps);
        const maxTs = Math.max(...timestamps);

        return {
            startDate: toIsoDate(minTs),
            endDate: toIsoDate(maxTs),
            label: `${new Date(minTs).toLocaleString()} - ${new Date(maxTs).toLocaleString()}`,
        };
    }, [rangedEvents]);

    const observabilityPayload = useMemo(() => {
        const topSlowEvents = [...rangedEvents]
            .sort((a, b) => Number(b.duration ?? 0) - Number(a.duration ?? 0))
            .slice(0, 12)
            .map((event) => ({
                id: event.id,
                type: event.type,
                name: event.name,
                route: event.route || null,
                durationMs: Math.round(Number(event.duration ?? 0)),
                timestamp: event.timestamp,
            }));

        const topRootCauses = causes.slice(0, 8).map((cause) => ({
            type: cause.type,
            severity: cause.severity,
            title: cause.title,
            description: cause.description,
            relatedEventCount: cause.relatedEventIds.length,
        }));

        return {
            period: {
                startDate: selectedPeriod.startDate,
                endDate: selectedPeriod.endDate,
            },
            session: session
                ? {
                      traceId: session.traceId,
                      route: session.route,
                      device: session.device,
                  }
                : null,
            totals: {
                events: rangedEvents.length,
                highlightedEvents: highlightedIds.size,
            },
            vitals,
            worstComponent,
            slowestApi,
            gpuStats,
            cacheMetrics,
            transitionMetrics,
            topSlowEvents,
            topRootCauses,
        };
    }, [
        cacheMetrics,
        causes,
        gpuStats,
        highlightedIds.size,
        rangedEvents,
        selectedPeriod.endDate,
        selectedPeriod.startDate,
        session,
        slowestApi,
        transitionMetrics,
        vitals,
        worstComponent,
    ]);

    const onGenerateAiSummary = useCallback(async () => {
        if (rangedEvents.length === 0) {
            setAiSummaryState((prev) => ({
                ...prev,
                error: 'No observability data available for the selected period.',
            }));
            return;
        }

        try {
            setAiSummaryState((prev) => ({ ...prev, loading: true, error: null }));

            const response = await fetch('/api/ai/observability-summary', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    observability: observabilityPayload,
                    startDate: selectedPeriod.startDate,
                    endDate: selectedPeriod.endDate,
                    lang: 'en',
                }),
            });

            const payload = (await response.json()) as {
                success?: boolean;
                error?: string;
                data?: {
                    report?: ObservabilityAiReport;
                    generatedAt?: string;
                };
            };

            if (!response.ok || !payload.success || !payload.data?.report) {
                throw new Error(payload.error || 'No AI summary was returned.');
            }

            setAiSummaryState({
                loading: false,
                error: null,
                report: payload.data.report,
                generatedAt: payload.data.generatedAt ?? new Date().toISOString(),
            });
        } catch (error) {
            setAiSummaryState((prev) => ({
                ...prev,
                loading: false,
                error:
                    error instanceof Error
                        ? error.message
                        : 'Failed to generate observability AI summary',
            }));
        }
    }, [
        observabilityPayload,
        rangedEvents.length,
        selectedPeriod.endDate,
        selectedPeriod.startDate,
    ]);

    const onCopyAiSummary = useCallback(async () => {
        if (!aiSummaryState.report) return;

        try {
            await navigator.clipboard.writeText(
                buildObservabilityReportText(
                    selectedPeriod.startDate,
                    selectedPeriod.endDate,
                    aiSummaryState.report
                )
            );
        } catch {
            setAiSummaryState((prev) => ({
                ...prev,
                error: 'Failed to copy AI summary report',
            }));
        }
    }, [aiSummaryState.report, selectedPeriod.endDate, selectedPeriod.startDate]);

    const onExportAiSummary = useCallback(() => {
        if (!aiSummaryState.report) return;

        const blob = new Blob(
            [
                buildObservabilityReportText(
                    selectedPeriod.startDate,
                    selectedPeriod.endDate,
                    aiSummaryState.report
                ),
            ],
            { type: 'text/plain;charset=utf-8' }
        );
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `observability-summary-${selectedPeriod.startDate}-${selectedPeriod.endDate}.txt`;
        link.click();
        URL.revokeObjectURL(url);
    }, [aiSummaryState.report, selectedPeriod.endDate, selectedPeriod.startDate]);

    return (
        <main className="space-y-6 p-4 md:p-6" aria-label="Unified observability overview">
            <OverviewHeader
                totalEvents={rangedEvents.length}
                live={live}
                onToggleLive={() => setLive(!live)}
                onGenerateAiSummary={onGenerateAiSummary}
                aiSummaryLoading={aiSummaryState.loading}
                session={session}
            />

            <AiSummaryCard
                loading={aiSummaryState.loading}
                error={aiSummaryState.error}
                report={aiSummaryState.report}
                generatedAt={aiSummaryState.generatedAt}
                periodLabel={selectedPeriod.label}
                onGenerate={onGenerateAiSummary}
                onCopy={onCopyAiSummary}
                onExport={onExportAiSummary}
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
