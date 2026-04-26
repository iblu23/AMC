'use client';

import { memo, useMemo, useRef, useState } from 'react';
import type { Event } from '@/lib/observability/correlation';
import { TimelineItem } from './TimelineItem';
import { domBatch } from '@/lib/performance/domBatch';

interface TooltipState {
    event: Event | null;
    x: number;
    y: number;
}

const LAYER_TOP: Record<string, number> = {
    vitals: 20,
    react: 52,
    api: 84,
    db: 116,
    gpu: 148,
};

function spanKind(event: Event): 'api' | 'db' | 'other' {
    if (event.type !== 'span') return 'other';
    const explicit = String(event.metadata?.span_kind || '');
    if (explicit === 'api' || explicit === 'db') return explicit;
    const lower = event.name.toLowerCase();
    if (lower.includes('/api/') || lower.includes('http') || lower.includes('fetch')) return 'api';
    if (lower.includes('db') || lower.includes('sql') || lower.includes('query')) return 'db';
    return 'other';
}

function layerTop(event: Event): number {
    if (event.type === 'vitals') return LAYER_TOP.vitals;
    if (event.type === 'react') return LAYER_TOP.react;
    if (event.type === 'gpu') return LAYER_TOP.gpu;
    const kind = spanKind(event);
    if (kind === 'api') return LAYER_TOP.api;
    if (kind === 'db') return LAYER_TOP.db;
    return LAYER_TOP.api;
}

export const Timeline = memo(function Timeline({
    events,
    highlightedIds,
    selectedEventId,
    onSelectEvent,
    selectedRange,
    onSelectRange,
}: {
    events: Event[];
    highlightedIds: Set<string>;
    selectedEventId: string | null;
    onSelectEvent: (eventId: string) => void;
    selectedRange: { start: number; end: number } | null;
    onSelectRange: (range: { start: number; end: number } | null) => void;
}) {
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState(0);
    const [tooltip, setTooltip] = useState<TooltipState>({ event: null, x: 0, y: 0 });
    const [dragStartPx, setDragStartPx] = useState<number | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    const domain = useMemo(() => {
        if (events.length === 0) return { min: 0, max: 1, span: 1 };
        const min = Math.min(
            ...events.map((event) => Number(event.metadata?.perfTime ?? event.timestamp))
        );
        const max = Math.max(
            ...events.map((event) => Number(event.metadata?.perfTime ?? event.timestamp))
        );
        return { min, max, span: Math.max(1, max - min) };
    }, [events]);

    const visibleWindow = useMemo(() => {
        const windowSpan = domain.span / zoom;
        const start = domain.min + pan * domain.span;
        const clampedStart = Math.max(domain.min, Math.min(domain.max - windowSpan, start));
        return { start: clampedStart, end: clampedStart + windowSpan };
    }, [domain.max, domain.min, domain.span, pan, zoom]);

    const visibleEvents = useMemo(() => {
        const scoped = events.filter((event) => {
            const ts = Number(event.metadata?.perfTime ?? event.timestamp);
            const inZoom = ts >= visibleWindow.start && ts <= visibleWindow.end;
            if (!inZoom) return false;
            if (!selectedRange) return true;
            return ts >= selectedRange.start && ts <= selectedRange.end;
        });

        return scoped.slice(-1200);
    }, [events, selectedRange, visibleWindow.end, visibleWindow.start]);

    const toPercent = (perfTime: number): number => {
        const pct =
            ((perfTime - visibleWindow.start) /
                Math.max(1, visibleWindow.end - visibleWindow.start)) *
            100;
        return Math.max(0, Math.min(100, pct));
    };

    const onWheel: React.WheelEventHandler<HTMLDivElement> = (event) => {
        event.preventDefault();
        const next = event.deltaY > 0 ? zoom * 0.9 : zoom * 1.1;
        setZoom(Math.max(1, Math.min(8, next)));
    };

    const onPointerDown: React.PointerEventHandler<HTMLDivElement> = (event) => {
        if (!containerRef.current) return;
        domBatch.measure(() => {
            const rect = containerRef.current!.getBoundingClientRect();
            domBatch.mutate(() => {
                const x = event.clientX - rect.left;
                setDragStartPx(x);
            });
        });
    };

    const onPointerUp: React.PointerEventHandler<HTMLDivElement> = (event) => {
        if (!containerRef.current || dragStartPx == null) return;
        domBatch.measure(() => {
            const rect = containerRef.current!.getBoundingClientRect();
            const endPx = event.clientX - rect.left;
            const startPct = Math.min(dragStartPx, endPx) / Math.max(1, rect.width);
            const endPct = Math.max(dragStartPx, endPx) / Math.max(1, rect.width);

            const start = visibleWindow.start + startPct * (visibleWindow.end - visibleWindow.start);
            const end = visibleWindow.start + endPct * (visibleWindow.end - visibleWindow.start);

            domBatch.mutate(() => {
                if (Math.abs(end - start) < 5) {
                    onSelectRange(null);
                } else {
                    onSelectRange({ start, end });
                }

                setDragStartPx(null);
            });
        });
    };

    if (events.length === 0) {
        return (
            <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-white/80 p-6 text-sm text-[rgba(46,25,43,0.55)]">
                No timeline events yet.
            </section>
        );
    }

    return (
        <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#2E192B]">Timeline</h3>
                <div className="flex items-center gap-2 text-xs text-[rgba(46,25,43,0.72)]">
                    <button
                        type="button"
                        className="rounded border border-[rgba(206,163,120,0.28)] bg-white/85 px-2 py-1"
                        onClick={() => setZoom((value) => Math.max(1, value * 0.9))}
                    >
                        -
                    </button>
                    <span>{zoom.toFixed(1)}x</span>
                    <button
                        type="button"
                        className="rounded border border-[rgba(206,163,120,0.28)] bg-white/85 px-2 py-1"
                        onClick={() => setZoom((value) => Math.min(8, value * 1.1))}
                    >
                        +
                    </button>
                    <button
                        type="button"
                        className="rounded border border-[rgba(206,163,120,0.28)] bg-white/85 px-2 py-1"
                        onClick={() => setPan((value) => Math.max(0, value - 0.05))}
                    >
                        Pan-
                    </button>
                    <button
                        type="button"
                        className="rounded border border-[rgba(206,163,120,0.28)] bg-white/85 px-2 py-1"
                        onClick={() => setPan((value) => Math.min(1, value + 0.05))}
                    >
                        Pan+
                    </button>
                </div>
            </div>

            <div
                ref={containerRef}
                className="relative h-[190px] overflow-hidden rounded-lg border border-[rgba(206,163,120,0.18)] bg-white/75"
                onWheel={onWheel}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
            >
                <div className="absolute left-2 top-2 text-[10px] text-[rgba(46,25,43,0.55)]">
                    Vitals
                </div>
                <div className="absolute left-2 top-9 text-[10px] text-[rgba(46,25,43,0.55)]">
                    React
                </div>
                <div className="absolute left-2 top-16 text-[10px] text-[rgba(46,25,43,0.55)]">
                    API
                </div>
                <div className="absolute left-2 top-23 text-[10px] text-[rgba(46,25,43,0.55)]">
                    DB
                </div>
                <div className="absolute left-2 top-30 text-[10px] text-[rgba(46,25,43,0.55)]">
                    GPU
                </div>

                {visibleEvents.map((event) => {
                    const perfTime = Number(event.metadata?.perfTime ?? event.timestamp);
                    const left = toPercent(perfTime);
                    const duration = Math.max(0, Number(event.duration ?? 0));
                    const width =
                        (duration / Math.max(1, visibleWindow.end - visibleWindow.start)) * 100;

                    return (
                        <TimelineItem
                            key={event.id}
                            event={event}
                            left={left}
                            width={width}
                            top={layerTop(event)}
                            highlighted={highlightedIds.has(event.id)}
                            selected={selectedEventId === event.id}
                            onClick={() => onSelectEvent(event.id)}
                            onHover={(value, x, y) => setTooltip({ event: value, x, y })}
                        />
                    );
                })}
            </div>

            {tooltip.event ? (
                <div
                    className="pointer-events-none fixed z-[2000] rounded border border-[rgba(206,163,120,0.28)] bg-white/95 px-2 py-1 text-xs text-[#2E192B] shadow"
                    style={{ left: tooltip.x + 12, top: tooltip.y + 12 }}
                >
                    <div className="font-semibold">{tooltip.event.name}</div>
                    <div>{tooltip.event.type}</div>
                    <div>{Math.round(Number(tooltip.event.duration ?? 0))}ms</div>
                </div>
            ) : null}
        </section>
    );
});
