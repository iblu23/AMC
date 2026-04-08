export interface Event {
    id: string;
    trace_id?: string;
    span_id?: string;
    route?: string;
    timestamp: number;
    type: 'vitals' | 'react' | 'span' | 'gpu' | 'asset';
    name: string;
    duration?: number;
    metadata?: Record<string, string | number | boolean | null | undefined>;
}

export interface CorrelationNode {
    id: string;
    event: Event;
}

export interface CorrelationEdge {
    source: string;
    target: string;
    reason: 'same-trace' | 'time-proximity' | 'lcp-react' | 'react-api' | 'api-db' | 'gpu-react';
    weight: number;
}

export interface CorrelationGraph {
    nodes: CorrelationNode[];
    edges: CorrelationEdge[];
}

export interface RootCause {
    id: string;
    type: 'slow-span' | 'render-storm' | 'gpu-fps-drop' | 'lcp-regression';
    severity: 'low' | 'medium' | 'high';
    title: string;
    description: string;
    relatedEventIds: string[];
}

function isApiSpan(event: Event): boolean {
    if (event.type !== 'span') return false;
    const lower = event.name.toLowerCase();
    return (
        lower.includes('/api/') ||
        lower.includes('http') ||
        lower.includes('fetch') ||
        event.metadata?.span_kind === 'api'
    );
}

function isDbSpan(event: Event): boolean {
    if (event.type !== 'span') return false;
    const lower = event.name.toLowerCase();
    return (
        lower.includes('db') ||
        lower.includes('sql') ||
        lower.includes('query') ||
        event.metadata?.span_kind === 'db'
    );
}

function uniqueEdgeKey(edge: CorrelationEdge): string {
    return `${edge.source}->${edge.target}:${edge.reason}`;
}

export function buildCorrelationGraph(events: Event[]): CorrelationGraph {
    const ordered = [...events].sort((a, b) => a.timestamp - b.timestamp);
    const nodes: CorrelationNode[] = ordered.map((event) => ({ id: event.id, event }));

    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    const edges: CorrelationEdge[] = [];
    const seen = new Set<string>();

    const addEdge = (edge: CorrelationEdge): void => {
        if (!nodeById.has(edge.source) || !nodeById.has(edge.target)) return;
        if (edge.source === edge.target) return;
        const key = uniqueEdgeKey(edge);
        if (seen.has(key)) return;
        seen.add(key);
        edges.push(edge);
    };

    const byTrace = new Map<string, Event[]>();
    ordered.forEach((event) => {
        if (!event.trace_id) return;
        const bucket = byTrace.get(event.trace_id);
        if (bucket) bucket.push(event);
        else byTrace.set(event.trace_id, [event]);
    });

    byTrace.forEach((group) => {
        for (let i = 0; i < group.length - 1; i += 1) {
            addEdge({
                source: group[i].id,
                target: group[i + 1].id,
                reason: 'same-trace',
                weight: 1,
            });
        }
    });

    for (let i = 0; i < ordered.length - 1; i += 1) {
        const current = ordered[i];
        const next = ordered[i + 1];
        const dt = Math.abs(next.timestamp - current.timestamp);
        if (!current.trace_id && !next.trace_id && dt <= 50) {
            addEdge({
                source: current.id,
                target: next.id,
                reason: 'time-proximity',
                weight: 0.45,
            });
        }
    }

    const lcpEvents = ordered.filter((event) => event.type === 'vitals' && event.name === 'LCP');
    const reactEvents = ordered.filter((event) => event.type === 'react');
    const apiEvents = ordered.filter(isApiSpan);
    const dbEvents = ordered.filter(isDbSpan);

    lcpEvents.forEach((lcp) => {
        reactEvents.forEach((react) => {
            if (Math.abs(react.timestamp - lcp.timestamp) <= 200) {
                addEdge({
                    source: lcp.id,
                    target: react.id,
                    reason: 'lcp-react',
                    weight: 0.8,
                });
            }
        });
    });

    reactEvents.forEach((react) => {
        apiEvents.forEach((api) => {
            if (Math.abs(api.timestamp - react.timestamp) <= 250) {
                addEdge({
                    source: react.id,
                    target: api.id,
                    reason: 'react-api',
                    weight: 0.78,
                });
            }
        });
    });

    apiEvents.forEach((api) => {
        dbEvents.forEach((db) => {
            if (Math.abs(db.timestamp - api.timestamp) <= 250) {
                addEdge({
                    source: api.id,
                    target: db.id,
                    reason: 'api-db',
                    weight: 0.74,
                });
            }
        });
    });

    const gpuSpikes = ordered.filter(
        (event) =>
            event.type === 'gpu' &&
            (Number(event.metadata?.fps ?? Number.POSITIVE_INFINITY) < 30 ||
                Number(event.duration ?? 0) > 30)
    );

    gpuSpikes.forEach((gpu) => {
        reactEvents.forEach((react) => {
            if (Math.abs(react.timestamp - gpu.timestamp) <= 120) {
                addEdge({
                    source: gpu.id,
                    target: react.id,
                    reason: 'gpu-react',
                    weight: 0.72,
                });
            }
        });
    });

    return { nodes, edges };
}

export function findRootCauses(graph: CorrelationGraph): RootCause[] {
    const causes: RootCause[] = [];

    const slowSpans = graph.nodes.filter(
        (node) => node.event.type === 'span' && Number(node.event.duration ?? 0) > 100
    );
    slowSpans.forEach((node) => {
        causes.push({
            id: `slow-span:${node.id}`,
            type: 'slow-span',
            severity: Number(node.event.duration ?? 0) > 500 ? 'high' : 'medium',
            title: 'Slow Span',
            description: `${node.event.name} took ${Math.round(Number(node.event.duration ?? 0))}ms`,
            relatedEventIds: [node.id],
        });
    });

    const rendersByName = new Map<string, CorrelationNode[]>();
    graph.nodes.forEach((node) => {
        if (node.event.type !== 'react') return;
        const key = node.event.name;
        const bucket = rendersByName.get(key);
        if (bucket) bucket.push(node);
        else rendersByName.set(key, [node]);
    });

    rendersByName.forEach((items, key) => {
        if (items.length <= 5) return;
        causes.push({
            id: `render-storm:${key}`,
            type: 'render-storm',
            severity: items.length > 12 ? 'high' : 'medium',
            title: 'Render Storm',
            description: `${key} rendered ${items.length} times`,
            relatedEventIds: items.map((item) => item.id),
        });
    });

    const lowFpsEvents = graph.nodes.filter(
        (node) =>
            node.event.type === 'gpu' &&
            Number(node.event.metadata?.fps ?? Number.POSITIVE_INFINITY) < 30
    );
    lowFpsEvents.forEach((node) => {
        causes.push({
            id: `gpu-fps:${node.id}`,
            type: 'gpu-fps-drop',
            severity: Number(node.event.metadata?.fps ?? 0) < 20 ? 'high' : 'medium',
            title: 'GPU FPS Drop',
            description: `FPS dropped to ${Number(node.event.metadata?.fps ?? 0).toFixed(1)}`,
            relatedEventIds: [node.id],
        });
    });

    const lcpRegressions = graph.nodes.filter(
        (node) =>
            node.event.type === 'vitals' &&
            node.event.name === 'LCP' &&
            node.event.metadata?.regression === true
    );
    lcpRegressions.forEach((node) => {
        causes.push({
            id: `lcp-regression:${node.id}`,
            type: 'lcp-regression',
            severity: 'high',
            title: 'LCP Regression',
            description: 'LCP exceeded baseline threshold',
            relatedEventIds: [node.id],
        });
    });

    return causes.sort((a, b) => {
        const score = (severity: RootCause['severity']) =>
            severity === 'high' ? 3 : severity === 'medium' ? 2 : 1;
        return score(b.severity) - score(a.severity);
    });
}
