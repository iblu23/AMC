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
        <section className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-[#2D202C]">Drilldown</h3>
            {!selectedEvent ? (
                <p className="mt-2 text-sm text-[#8FA0B4]">Select an event from timeline.</p>
            ) : (
                <>
                    <div className="mt-2 rounded-lg border border-[#EDE7E2] bg-[#FCFBFA] p-3 text-xs text-[#5A6A7E]">
                        <div className="font-semibold text-[#2D202C]">{selectedEvent.name}</div>
                        <div>Type: {selectedEvent.type}</div>
                        <div>Route: {selectedEvent.route || 'unknown'}</div>
                        <div>Duration: {Math.round(Number(selectedEvent.duration ?? 0))}ms</div>
                        <div>Trace: {selectedEvent.trace_id || 'missing'}</div>
                    </div>
                    <div className="mt-3 max-h-48 space-y-1 overflow-auto text-xs">
                        {related.map((event) => (
                            <div
                                key={event.id}
                                className="rounded border border-[#EDE7E2] bg-white px-2 py-1 text-[#5A6A7E]"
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
