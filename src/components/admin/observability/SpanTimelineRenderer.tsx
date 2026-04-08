'use client';

import { memo, useMemo } from 'react';
import type { ObservabilityMetric } from '../../../../lib/observability/schema';

type TraceMetric = ObservabilityMetric<'trace'>;

interface NormalizedSpan {
    id: string;
    parentId?: string;
    name: string;
    start: number;
    end: number;
    duration: number;
    provider: string;
    status: string;
    isSlow: boolean;
    isError: boolean;
    depth: number;
}

function normalizeSpan(metric: TraceMetric): NormalizedSpan {
    const payload = metric.payload;
    const start = payload.start_time || metric.context.timestamp;
    const explicitEnd = payload.end_time;
    const durationFromPayload = payload.duration_ms;
    const end =
        explicitEnd ??
        (typeof durationFromPayload === 'number' ? start + durationFromPayload : start + 1);
    const duration = Math.max(0, end - start);
    const status = payload.status || 'ok';

    return {
        id: payload.span_id,
        parentId: payload.parent_span_id,
        name: payload.name,
        start,
        end,
        duration,
        provider: payload.provider || 'internal',
        status,
        isSlow: duration > 250,
        isError: status === 'error',
        depth: 0,
    };
}

function computeDepths(spans: NormalizedSpan[]): NormalizedSpan[] {
    const byId = new Map(spans.map((span) => [span.id, span]));

    return spans.map((span) => {
        let depth = 0;
        let cursor = span.parentId;
        let guard = 0;

        while (cursor && guard < 30) {
            const parent = byId.get(cursor);
            if (!parent) break;
            depth += 1;
            cursor = parent.parentId;
            guard += 1;
        }

        return {
            ...span,
            depth,
        };
    });
}

export const SpanTimelineRenderer = memo(function SpanTimelineRenderer({
    spans,
}: {
    spans: TraceMetric[];
}) {
    const normalized = useMemo(() => {
        if (spans.length === 0) return [];
        const base = spans.map(normalizeSpan).sort((a, b) => a.start - b.start);
        return computeDepths(base);
    }, [spans]);

    const domain = useMemo(() => {
        if (normalized.length === 0) {
            return { min: 0, max: 1, span: 1 };
        }

        const min = Math.min(...normalized.map((entry) => entry.start));
        const max = Math.max(...normalized.map((entry) => entry.end));
        return { min, max, span: Math.max(1, max - min) };
    }, [normalized]);

    if (normalized.length === 0) {
        return <p className="text-sm text-[#8FA0B4]">No spans for selected trace.</p>;
    }

    return (
        <div className="space-y-2">
            {normalized.map((span) => {
                const left = ((span.start - domain.min) / domain.span) * 100;
                const width = Math.max(1.2, (span.duration / domain.span) * 100);
                const bg = span.isError
                    ? 'bg-red-500'
                    : span.isSlow
                      ? 'bg-amber-500'
                      : span.provider === 'opentelemetry'
                        ? 'bg-[#1D5394]'
                        : span.provider === 'sentry'
                          ? 'bg-violet-600'
                          : 'bg-[#CEA277]';

                return (
                    <div key={`${span.id}-${span.start}`} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                            <span
                                className="truncate text-[#2D202C]"
                                style={{ paddingLeft: `${span.depth * 10}px` }}
                            >
                                {span.name}
                            </span>
                            <span className="text-[#5A6A7E]">
                                {Math.round(span.duration)} ms · {span.status}
                            </span>
                        </div>
                        <div className="relative h-5 rounded bg-[#F2EFEC]">
                            <div
                                className={`absolute top-0 h-5 rounded ${bg}`}
                                style={{ left: `${left}%`, width: `${width}%` }}
                                title={`${span.name} (${Math.round(span.duration)} ms)`}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
});
