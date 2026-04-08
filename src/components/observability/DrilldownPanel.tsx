'use client';

import { memo, useMemo } from 'react';
import type { CorrelationGraph, Event } from '@/lib/observability/correlation';

export const DrilldownPanel = memo(function DrilldownPanel({
    selectedEvent,
    graph,
}: {
    selectedEvent: Event | null;
    graph: CorrelationGraph;
}) {
    const related = useMemo(() => {
        if (!selectedEvent) return [];
        const touched = new Set<string>([selectedEvent.id]);

        graph.edges.forEach((edge) => {
            if (edge.source === selectedEvent.id || edge.target === selectedEvent.id) {
                touched.add(edge.source);
                touched.add(edge.target);
            }
        });

        return graph.nodes
            .filter((node) => touched.has(node.id))
            .map((node) => node.event)
            .sort((a, b) => a.timestamp - b.timestamp);
    }, [graph.edges, graph.nodes, selectedEvent]);

    return (
        <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <h3 className="text-sm font-semibold text-[#2E192B]">Drilldown</h3>
            {!selectedEvent ? (
                <p className="mt-2 text-sm text-[rgba(46,25,43,0.55)]">
                    Select an event from timeline.
                </p>
            ) : (
                <>
                    <div className="mt-2 rounded-lg border border-[rgba(206,163,120,0.18)] bg-white/75 p-3 text-xs text-[rgba(46,25,43,0.72)]">
                        <div className="font-semibold text-[#2E192B]">{selectedEvent.name}</div>
                        <div>Type: {selectedEvent.type}</div>
                        <div>Route: {selectedEvent.route || 'unknown'}</div>
                        <div>Duration: {Math.round(Number(selectedEvent.duration ?? 0))}ms</div>
                        <div>Trace: {selectedEvent.trace_id || 'missing'}</div>
                    </div>
                    <div className="mt-3 max-h-48 space-y-1 overflow-auto text-xs">
                        {related.map((event) => (
                            <div
                                key={event.id}
                                className="rounded border border-[rgba(206,163,120,0.18)] bg-white/85 px-2 py-1 text-[rgba(46,25,43,0.72)]"
                            >
                                {event.type} · {event.name} ·{' '}
                                {Math.round(Number(event.duration ?? 0))}ms
                            </div>
                        ))}
                    </div>
                </>
            )}
        </section>
    );
});
