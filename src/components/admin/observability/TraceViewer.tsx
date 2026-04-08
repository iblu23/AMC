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
            <section className="rounded-[2rem] border border-dashed border-[rgba(206,163,120,0.28)] bg-white/80 p-6 text-center text-sm text-[rgba(46,25,43,0.55)]">
                Select a trace to view full timeline.
            </section>
        );
    }

    return (
        <section className="space-y-4 rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <header className="grid grid-cols-2 gap-3 text-xs md:grid-cols-6">
                <div>
                    <p className="text-[rgba(46,25,43,0.72)]">Trace ID</p>
                    <p className="truncate font-semibold text-[#2E192B]">{traceId}</p>
                </div>
                <div>
                    <p className="text-[rgba(46,25,43,0.72)]">Total Duration</p>
                    <p className="font-semibold text-[#2E192B]">
                        {Math.round(summary.duration)} ms
                    </p>
                </div>
                <div>
                    <p className="text-[rgba(46,25,43,0.72)]">Route</p>
                    <p className="truncate font-semibold text-[#2E192B]">{summary.route}</p>
                </div>
                <div>
                    <p className="text-[rgba(46,25,43,0.72)]">API Calls</p>
                    <p className="font-semibold text-[#2E192B]">{summary.apiCalls}</p>
                </div>
                <div>
                    <p className="text-[rgba(46,25,43,0.72)]">DB Queries</p>
                    <p className="font-semibold text-[#2E192B]">{summary.dbQueries}</p>
                </div>
                <div>
                    <p className="text-[rgba(46,25,43,0.72)]">Slow/Error</p>
                    <p className="font-semibold text-[#2E192B]">
                        {summary.slowCount}/{summary.errorCount}
                    </p>
                </div>
            </header>

            <SpanTimelineRenderer spans={spans} />
        </section>
    );
});
