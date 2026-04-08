'use client';

import { memo, useEffect, useMemo, useState } from 'react';
import type { ObservabilityMetric } from '../../../../lib/observability/schema';
import { getOrCreateObservabilityStore } from '../../../../lib/observability/store';

type ReactMetric = ObservabilityMetric<'react_performance'>;
type SortKey = 'component' | 'count' | 'avg' | 'worst' | 'slowCount' | 'unnecessaryCount';

type SortDirection = 'asc' | 'desc';

interface RowStats {
    component: string;
    route: string;
    count: number;
    avg: number;
    worst: number;
    slowCount: number;
    unnecessaryCount: number;
    renderReason: string;
    propsDiffSummary: string;
}

function round(value: number): number {
    return Number(value.toFixed(2));
}

function parseUnnecessary(metric: ReactMetric): boolean {
    const reason = (metric.payload.render_reason || '').toLowerCase();
    const diff = (metric.payload.props_diff_summary || '').toLowerCase();
    return reason.includes('same') || reason.includes('unnecessary') || diff.includes('no-change');
}

function getRoute(metric: ReactMetric): string {
    return metric.context.route || '/';
}

function getReason(metric: ReactMetric): string {
    return metric.payload.render_reason || 'unknown';
}

function getPropsDiff(metric: ReactMetric): string {
    return metric.payload.props_diff_summary || 'n/a';
}

function uniqueSorted(values: string[]): string[] {
    return [...new Set(values)].filter(Boolean).sort((a, b) => a.localeCompare(b));
}

function toRows(metrics: ReactMetric[]): RowStats[] {
    const groups = new Map<string, ReactMetric[]>();

    metrics.forEach((metric) => {
        const key = `${metric.payload.component}@@${getRoute(metric)}`;
        const bucket = groups.get(key);
        if (bucket) {
            bucket.push(metric);
        } else {
            groups.set(key, [metric]);
        }
    });

    return Array.from(groups.entries()).map(([key, bucket]) => {
        const [component, route] = key.split('@@');
        const durations = bucket.map((entry) => entry.payload.actual_duration_ms);
        const count = bucket.length;
        const slowCount = durations.filter((value) => value > 16).length;
        const unnecessaryCount = bucket.filter(parseUnnecessary).length;
        const avg = durations.reduce((sum, value) => sum + value, 0) / Math.max(1, count);
        const worst = Math.max(...durations);
        const reason = getReason(bucket[bucket.length - 1]);
        const diffSummary = getPropsDiff(bucket[bucket.length - 1]);

        return {
            component,
            route,
            count,
            avg: round(avg),
            worst: round(worst),
            slowCount,
            unnecessaryCount,
            renderReason: reason,
            propsDiffSummary: diffSummary,
        };
    });
}

function sortRows(rows: RowStats[], key: SortKey, direction: SortDirection): RowStats[] {
    const signed = direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
        const left = a[key];
        const right = b[key];

        if (typeof left === 'string' && typeof right === 'string') {
            return signed * left.localeCompare(right);
        }

        return signed * (Number(left) - Number(right));
    });
}

const FlamegraphBars = memo(function FlamegraphBars({ rows }: { rows: RowStats[] }) {
    if (rows.length === 0) {
        return <p className="text-sm text-[rgba(46,25,43,0.55)]">No profiler data yet.</p>;
    }

    const worst = Math.max(1, ...rows.map((row) => row.worst));

    return (
        <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <h3 className="mb-3 text-sm font-semibold text-[#2E192B]">
                Flamegraph (Top 10 Worst Components)
            </h3>
            <div className="space-y-2">
                {rows.slice(0, 10).map((row) => {
                    const width = Math.max(2, (row.worst / worst) * 100);
                    const tone =
                        row.worst > 16
                            ? 'from-red-500 to-orange-400'
                            : 'from-[#1D5394] to-[#CEA277]';

                    return (
                        <div key={`${row.component}-${row.route}`} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                                <span className="truncate font-medium text-[#2E192B]">
                                    {row.component}
                                </span>
                                <span className="text-[rgba(46,25,43,0.72)]">{row.worst} ms</span>
                            </div>
                            <div className="h-4 rounded bg-[#F3F1EF]">
                                <div
                                    className={`h-4 rounded bg-gradient-to-r ${tone} transition-all duration-200 ease-in-out`}
                                    style={{ width: `${width}%` }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
});

const StatsHeader = memo(function StatsHeader({
    total,
    slow,
    unnecessary,
}: {
    total: number;
    slow: number;
    unnecessary: number;
}) {
    return (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-white/85 p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_30px_rgba(46,25,43,0.06)]">
                <p className="text-xs text-[rgba(46,25,43,0.72)]">Components Tracked</p>
                <p className="mt-1 text-xl font-bold text-[#2E192B]">{total}</p>
            </article>
            <article className="rounded-2xl border border-red-200 bg-red-50 p-4 shadow-sm">
                <p className="text-xs text-red-700">Renders &gt; 16ms</p>
                <p className="mt-1 text-xl font-bold text-red-700">{slow}</p>
            </article>
            <article className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
                <p className="text-xs text-amber-700">Unnecessary Re-renders</p>
                <p className="mt-1 text-xl font-bold text-amber-700">{unnecessary}</p>
            </article>
        </section>
    );
});

function getStoreReactMetrics(): ReactMetric[] {
    if (typeof window === 'undefined') return [];
    const store = getOrCreateObservabilityStore();
    return Array.isArray(store.react) ? [...store.react] : [];
}

export default function ObservabilityReactDashboard() {
    const [rowsSource, setRowsSource] = useState<ReactMetric[]>([]);
    const [selectedRoute, setSelectedRoute] = useState('all');
    const [query, setQuery] = useState('');
    const [sortKey, setSortKey] = useState<SortKey>('worst');
    const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const store = getOrCreateObservabilityStore();
        setRowsSource(getStoreReactMetrics());

        const unsubscribe = store.subscribe((next) => {
            setRowsSource(Array.isArray(next.react) ? [...next.react] : []);
        });

        return unsubscribe;
    }, []);

    const routeOptions = useMemo(
        () => uniqueSorted(rowsSource.map((metric) => getRoute(metric))),
        [rowsSource]
    );

    const normalizedQuery = query.trim().toLowerCase();

    const rows = useMemo(() => {
        const filteredByRoute =
            selectedRoute === 'all'
                ? rowsSource
                : rowsSource.filter((metric) => getRoute(metric) === selectedRoute);

        const filtered = normalizedQuery
            ? filteredByRoute.filter((metric) =>
                  metric.payload.component.toLowerCase().includes(normalizedQuery)
              )
            : filteredByRoute;

        const groupedRows = toRows(filtered);
        return sortRows(groupedRows, sortKey, sortDirection);
    }, [normalizedQuery, rowsSource, selectedRoute, sortDirection, sortKey]);

    const stats = useMemo(() => {
        const total = rows.length;
        const slow = rows.reduce((sum, row) => sum + row.slowCount, 0);
        const unnecessary = rows.reduce((sum, row) => sum + row.unnecessaryCount, 0);
        return { total, slow, unnecessary };
    }, [rows]);

    const worstTop10 = useMemo(() => sortRows(rows, 'worst', 'desc').slice(0, 10), [rows]);

    const onSort = (nextKey: SortKey) => {
        if (sortKey === nextKey) {
            setSortDirection((value) => (value === 'asc' ? 'desc' : 'asc'));
            return;
        }

        setSortKey(nextKey);
        setSortDirection('desc');
    };

    return (
        <main className="space-y-6 p-4 md:p-6" aria-label="React performance dashboard">
            <header className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h1 className="text-lg font-semibold text-[#2E192B]">
                    Observability React Performance
                </h1>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <label className="text-xs text-[rgba(46,25,43,0.72)]">
                        Route Filter
                        <select
                            value={selectedRoute}
                            onChange={(event) => setSelectedRoute(event.target.value)}
                            className="mt-1 w-full rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/90 px-2 py-1.5 text-sm text-[#2E192B]"
                        >
                            <option value="all">All routes</option>
                            {routeOptions.map((route) => (
                                <option key={route} value={route}>
                                    {route}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="text-xs text-[rgba(46,25,43,0.72)]">
                        Component Search
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search component"
                            className="mt-1 w-full rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/90 px-2 py-1.5 text-sm text-[#2E192B]"
                        />
                    </label>
                </div>
            </header>

            <StatsHeader total={stats.total} slow={stats.slow} unnecessary={stats.unnecessary} />

            <FlamegraphBars rows={worstTop10} />

            <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h3 className="mb-3 text-sm font-semibold text-[#2E192B]">
                    Component Render Table
                </h3>
                {rows.length === 0 ? (
                    <p className="text-sm text-[rgba(46,25,43,0.55)]">
                        No React profiler samples available.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-[#EEE8E4] text-[#5A6A7E]">
                                    <th className="px-2 py-2">
                                        <button type="button" onClick={() => onSort('component')}>
                                            Component
                                        </button>
                                    </th>
                                    <th className="px-2 py-2">Route</th>
                                    <th className="px-2 py-2">
                                        <button type="button" onClick={() => onSort('count')}>
                                            Renders
                                        </button>
                                    </th>
                                    <th className="px-2 py-2">
                                        <button type="button" onClick={() => onSort('avg')}>
                                            Avg ms
                                        </button>
                                    </th>
                                    <th className="px-2 py-2">
                                        <button type="button" onClick={() => onSort('worst')}>
                                            Worst ms
                                        </button>
                                    </th>
                                    <th className="px-2 py-2">
                                        <button type="button" onClick={() => onSort('slowCount')}>
                                            &gt;16ms
                                        </button>
                                    </th>
                                    <th className="px-2 py-2">
                                        <button
                                            type="button"
                                            onClick={() => onSort('unnecessaryCount')}
                                        >
                                            Unnecessary
                                        </button>
                                    </th>
                                    <th className="px-2 py-2">Render reason</th>
                                    <th className="px-2 py-2">Props diff summary</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => {
                                    const hot = row.worst > 16 || row.unnecessaryCount > 0;
                                    return (
                                        <tr
                                            key={`${row.component}-${row.route}`}
                                            className={`border-b border-[#F3EFEC] ${hot ? 'bg-red-50/40' : ''}`}
                                        >
                                            <td className="px-2 py-2 font-medium text-[#2D202C]">
                                                {row.component}
                                            </td>
                                            <td className="px-2 py-2 text-[#5A6A7E]">
                                                {row.route}
                                            </td>
                                            <td className="px-2 py-2 text-[#5A6A7E]">
                                                {row.count}
                                            </td>
                                            <td className="px-2 py-2 text-[#5A6A7E]">{row.avg}</td>
                                            <td className="px-2 py-2 text-[#5A6A7E]">
                                                {row.worst}
                                            </td>
                                            <td className="px-2 py-2 text-red-700">
                                                {row.slowCount}
                                            </td>
                                            <td className="px-2 py-2 text-amber-700">
                                                {row.unnecessaryCount}
                                            </td>
                                            <td className="px-2 py-2 text-[#5A6A7E]">
                                                {row.renderReason}
                                            </td>
                                            <td className="px-2 py-2 text-[#5A6A7E]">
                                                {row.propsDiffSummary}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}
