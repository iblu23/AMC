'use client';

import { memo, useEffect, useMemo, useState } from 'react';
import * as Sentry from '@sentry/nextjs';
import type { ObservabilityMetric } from '../../../../lib/observability/schema';
import { getOrCreateObservabilityStore } from '../../../../lib/observability/store';
import { TraceViewer } from './TraceViewer';

type TraceMetric = ObservabilityMetric<'trace'>;

interface TraceRow {
    traceId: string;
    route: string;
    duration: number;
    spanCount: number;
    hasError: boolean;
    latest: number;
}

function getStoreTraces(): TraceMetric[] {
    if (typeof window === 'undefined') return [];
    const store = getOrCreateObservabilityStore();
    return Array.isArray(store.traces) ? [...store.traces] : [];
}

function spanEnd(span: TraceMetric): number {
    const start = span.payload.start_time || span.context.timestamp;
    if (typeof span.payload.end_time === 'number') return span.payload.end_time;
    if (typeof span.payload.duration_ms === 'number') return start + span.payload.duration_ms;
    return start;
}

function buildRows(traces: TraceMetric[]): TraceRow[] {
    const groups = new Map<string, TraceMetric[]>();

    traces.forEach((trace) => {
        const traceId = trace.context.trace_id;
        if (!traceId) return;
        const bucket = groups.get(traceId);
        if (bucket) bucket.push(trace);
        else groups.set(traceId, [trace]);
    });

    return Array.from(groups.entries())
        .map(([traceId, spans]) => {
            const starts = spans.map((span) => span.payload.start_time || span.context.timestamp);
            const ends = spans.map(spanEnd);
            const hasError = spans.some((span) => span.payload.status === 'error');
            const latest = Math.max(...spans.map((span) => span.context.timestamp));

            return {
                traceId,
                route: spans[0].context.route || 'unknown',
                duration: Math.max(0, Math.max(...ends) - Math.min(...starts)),
                spanCount: spans.length,
                hasError,
                latest,
            };
        })
        .sort((a, b) => b.latest - a.latest);
}

function sentryTraceHint(): TraceRow[] {
    try {
        const traceData = (Sentry.getTraceData?.() || {}) as Record<string, string>;
        const sentryTraceHeader = traceData['sentry-trace'];
        if (!sentryTraceHeader) return [];

        const traceId = sentryTraceHeader.split('-')[0];
        if (!traceId) return [];

        return [
            {
                traceId,
                route: typeof window !== 'undefined' ? window.location.pathname : 'unknown',
                duration: 0,
                spanCount: 0,
                hasError: false,
                latest: Date.now(),
            },
        ];
    } catch {
        return [];
    }
}

const TraceList = memo(function TraceList({
    rows,
    selectedTraceId,
    onSelect,
}: {
    rows: TraceRow[];
    selectedTraceId: string | null;
    onSelect: (traceId: string) => void;
}) {
    if (rows.length === 0) {
        return <p className="text-sm text-[#8FA0B4]">No traces available.</p>;
    }

    return (
        <div className="max-h-[420px] overflow-auto">
            <table className="min-w-full text-left text-xs">
                <thead>
                    <tr className="border-b border-[#EEE8E4] text-[#5A6A7E]">
                        <th className="px-2 py-2">trace_id</th>
                        <th className="px-2 py-2">route</th>
                        <th className="px-2 py-2">duration</th>
                        <th className="px-2 py-2">spans</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr
                            key={row.traceId}
                            className={`cursor-pointer border-b border-[#F3EFEC] transition-colors ${
                                selectedTraceId === row.traceId
                                    ? 'bg-[#EEF3FA]'
                                    : row.hasError
                                      ? 'bg-red-50/50'
                                      : 'hover:bg-[#F8F5F3]'
                            }`}
                            onClick={() => onSelect(row.traceId)}
                        >
                            <td className="px-2 py-2 font-medium text-[#2D202C]">{row.traceId}</td>
                            <td className="px-2 py-2 text-[#5A6A7E]">{row.route}</td>
                            <td className="px-2 py-2 text-[#5A6A7E]">
                                {Math.round(row.duration)} ms
                            </td>
                            <td className="px-2 py-2 text-[#5A6A7E]">{row.spanCount}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
});

export default function ObservabilityTracesDashboard() {
    const [traceMetrics, setTraceMetrics] = useState<TraceMetric[]>([]);
    const [minDuration, setMinDuration] = useState(0);
    const [errorsOnly, setErrorsOnly] = useState(false);
    const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const store = getOrCreateObservabilityStore();
        setTraceMetrics(getStoreTraces());

        const unsubscribe = store.subscribe((next) => {
            setTraceMetrics(Array.isArray(next.traces) ? [...next.traces] : []);
        });

        return unsubscribe;
    }, []);

    const rows = useMemo(() => {
        const fromStore = buildRows(traceMetrics);
        const sentryRows = sentryTraceHint();
        const merged = [...fromStore];

        sentryRows.forEach((row) => {
            if (!merged.some((existing) => existing.traceId === row.traceId)) {
                merged.push(row);
            }
        });

        return merged
            .filter((row) => row.duration >= minDuration)
            .filter((row) => (errorsOnly ? row.hasError : true))
            .sort((a, b) => b.latest - a.latest);
    }, [errorsOnly, minDuration, traceMetrics]);

    useEffect(() => {
        if (rows.length === 0) {
            setSelectedTraceId(null);
            return;
        }

        if (!selectedTraceId || !rows.some((row) => row.traceId === selectedTraceId)) {
            setSelectedTraceId(rows[0].traceId);
        }
    }, [rows, selectedTraceId]);

    return (
        <main className="space-y-6 p-4 md:p-6" aria-label="Tracing dashboard">
            <header className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
                <h1 className="text-lg font-semibold text-[#2D202C]">Observability Traces</h1>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <label className="text-xs text-[#5A6A7E]">
                        Min Duration (ms)
                        <input
                            type="number"
                            min={0}
                            value={minDuration}
                            onChange={(event) =>
                                setMinDuration(Math.max(0, Number(event.target.value) || 0))
                            }
                            className="mt-1 w-full rounded-lg border border-[#D9D2CE] bg-white px-2 py-1.5 text-sm"
                        />
                    </label>
                    <label className="flex items-end gap-2 text-xs text-[#5A6A7E]">
                        <input
                            type="checkbox"
                            checked={errorsOnly}
                            onChange={(event) => setErrorsOnly(event.target.checked)}
                        />
                        Errors only
                    </label>
                </div>
            </header>

            <section className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
                <h2 className="mb-3 text-sm font-semibold text-[#2D202C]">
                    Trace List (Latest First)
                </h2>
                <TraceList
                    rows={rows}
                    selectedTraceId={selectedTraceId}
                    onSelect={setSelectedTraceId}
                />
            </section>

            <TraceViewer traceId={selectedTraceId} traces={traceMetrics} />
        </main>
    );
}
