'use client';

import { memo, useMemo } from 'react';
import type { ObservabilityMetric } from '../../../../lib/observability/schema';
import { SpanTimelineRenderer } from './SpanTimelineRenderer';

type TraceMetric = ObservabilityMetric<'trace'>;

interface TraceViewerProps {
    traceId: string | null;
    traces: TraceMetric[];
}

function detectApiCalls(spans: TraceMetric[]): number {
    return spans.filter((span) => {
        const name = span.payload.name.toLowerCase();
        return name.includes('/api/') || name.includes('http') || name.includes('fetch');
    }).length;
}

function detectDbQueries(spans: TraceMetric[]): number {
    return spans.filter((span) => {
        const name = span.payload.name.toLowerCase();
        const attrs = span.payload.attributes || {};
        const joined = `${name} ${Object.keys(attrs).join(' ')}`.toLowerCase();
        return joined.includes('db') || joined.includes('sql') || joined.includes('query');
    }).length;
}

function summarize(spans: TraceMetric[]) {
    if (spans.length === 0) {
        return {
            duration: 0,
            slowCount: 0,
            errorCount: 0,
            route: 'unknown',
            apiCalls: 0,
            dbQueries: 0,
        };
    }

    const starts = spans.map((span) => span.payload.start_time || span.context.timestamp);
    const ends = spans.map((span) => {
        const start = span.payload.start_time || span.context.timestamp;
        if (typeof span.payload.end_time === 'number') return span.payload.end_time;
        if (typeof span.payload.duration_ms === 'number') return start + span.payload.duration_ms;
        return start;
    });

    const slowCount = spans.filter((span) => {
        const duration =
            span.payload.duration_ms ??
            Math.max(
                0,
                (span.payload.end_time || span.context.timestamp) - span.payload.start_time
            );
        return duration > 250;
    }).length;

    const errorCount = spans.filter((span) => span.payload.status === 'error').length;

    return {
        duration: Math.max(0, Math.max(...ends) - Math.min(...starts)),
        slowCount,
        errorCount,
        route: spans[0].context.route || 'unknown',
        apiCalls: detectApiCalls(spans),
        dbQueries: detectDbQueries(spans),
    };
}

export const TraceViewer = memo(function TraceViewer({ traceId, traces }: TraceViewerProps) {
    const spans = useMemo(
        () => (traceId ? traces.filter((trace) => trace.context.trace_id === traceId) : []),
        [traceId, traces]
    );

    const summary = useMemo(() => summarize(spans), [spans]);

    if (!traceId) {
        return (
            <section className="rounded-2xl border border-dashed border-[#D9D2CE] bg-white p-6 text-center text-sm text-[#8FA0B4]">
                Select a trace to view full timeline.
            </section>
        );
    }

    return (
        <section className="space-y-4 rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
            <header className="grid grid-cols-2 gap-3 text-xs md:grid-cols-6">
                <div>
                    <p className="text-[#5A6A7E]">Trace ID</p>
                    <p className="truncate font-semibold text-[#2D202C]">{traceId}</p>
                </div>
                <div>
                    <p className="text-[#5A6A7E]">Total Duration</p>
                    <p className="font-semibold text-[#2D202C]">
                        {Math.round(summary.duration)} ms
                    </p>
                </div>
                <div>
                    <p className="text-[#5A6A7E]">Route</p>
                    <p className="truncate font-semibold text-[#2D202C]">{summary.route}</p>
                </div>
                <div>
                    <p className="text-[#5A6A7E]">API Calls</p>
                    <p className="font-semibold text-[#2D202C]">{summary.apiCalls}</p>
                </div>
                <div>
                    <p className="text-[#5A6A7E]">DB Queries</p>
                    <p className="font-semibold text-[#2D202C]">{summary.dbQueries}</p>
                </div>
                <div>
                    <p className="text-[#5A6A7E]">Slow/Error</p>
                    <p className="font-semibold text-[#2D202C]">
                        {summary.slowCount}/{summary.errorCount}
                    </p>
                </div>
            </header>

            <SpanTimelineRenderer spans={spans} />
        </section>
    );
});
