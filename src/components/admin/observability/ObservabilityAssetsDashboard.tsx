'use client';

import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
    loadAssetDashboardDataset,
    type AssetDashboardRow,
    type AssetGroup,
} from '@/lib/observability/assetManifestLoader';

type SortMode = 'savings' | 'original' | 'optimized';

const PAGE_SIZE = 200;

function formatBytes(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let value = bytes;
    let unitIndex = 0;
    while (value >= 1024 && unitIndex < units.length - 1) {
        value /= 1024;
        unitIndex += 1;
    }
    return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[unitIndex]}`;
}

function groupMatches(group: AssetGroup, selected: AssetGroup | 'all'): boolean {
    return selected === 'all' || group === selected;
}

function flagMatches(
    row: AssetDashboardRow,
    flag: 'all' | 'oversized' | 'duplicates' | 'unused'
): boolean {
    if (flag === 'all') return true;
    if (flag === 'oversized') return row.isOversized;
    if (flag === 'duplicates') return row.isDuplicate;
    return row.isUnused;
}

const FilterBar = memo(function FilterBar({
    search,
    onSearch,
    group,
    onGroup,
    flag,
    onFlag,
    sort,
    onSort,
}: {
    search: string;
    onSearch: (value: string) => void;
    group: AssetGroup | 'all';
    onGroup: (value: AssetGroup | 'all') => void;
    flag: 'all' | 'oversized' | 'duplicates' | 'unused';
    onFlag: (value: 'all' | 'oversized' | 'duplicates' | 'unused') => void;
    sort: SortMode;
    onSort: (value: SortMode) => void;
}) {
    return (
        <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <label className="text-xs text-[rgba(46,25,43,0.72)]">
                    Search
                    <input
                        value={search}
                        onChange={(event) => onSearch(event.target.value)}
                        placeholder="Path, format, variant"
                        className="mt-1 w-full rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/90 px-2 py-1.5 text-sm text-[#2E192B]"
                    />
                </label>
                <label className="text-xs text-[rgba(46,25,43,0.72)]">
                    Group
                    <select
                        value={group}
                        onChange={(event) => onGroup(event.target.value as AssetGroup | 'all')}
                        className="mt-1 w-full rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/90 px-2 py-1.5 text-sm text-[#2E192B]"
                    >
                        <option value="all">All</option>
                        <option value="images">Images</option>
                        <option value="textures">Textures</option>
                        <option value="models">Models</option>
                        <option value="fonts">Fonts</option>
                    </select>
                </label>
                <label className="text-xs text-[rgba(46,25,43,0.72)]">
                    Highlight
                    <select
                        value={flag}
                        onChange={(event) =>
                            onFlag(
                                event.target.value as 'all' | 'oversized' | 'duplicates' | 'unused'
                            )
                        }
                        className="mt-1 w-full rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/90 px-2 py-1.5 text-sm text-[#2E192B]"
                    >
                        <option value="all">All assets</option>
                        <option value="oversized">Oversized</option>
                        <option value="duplicates">Duplicates</option>
                        <option value="unused">Unused</option>
                    </select>
                </label>
                <label className="text-xs text-[rgba(46,25,43,0.72)]">
                    Sort
                    <select
                        value={sort}
                        onChange={(event) => onSort(event.target.value as SortMode)}
                        className="mt-1 w-full rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/90 px-2 py-1.5 text-sm text-[#2E192B]"
                    >
                        <option value="savings">Savings %</option>
                        <option value="original">Original size</option>
                        <option value="optimized">Optimized size</option>
                    </select>
                </label>
            </div>
        </section>
    );
});

const AssetTable = memo(function AssetTable({ rows }: { rows: AssetDashboardRow[] }) {
    if (rows.length === 0) {
        return (
            <p className="text-sm text-[rgba(46,25,43,0.55)]">No assets match current filters.</p>
        );
    }

    return (
        <div className="max-h-[60vh] overflow-auto">
            <table className="min-w-full text-left text-xs">
                <thead>
                    <tr className="sticky top-0 border-b border-[#EEE8E4] bg-white/95 text-[rgba(46,25,43,0.72)]">
                        <th className="px-2 py-2">Asset</th>
                        <th className="px-2 py-2">Group</th>
                        <th className="px-2 py-2">Original</th>
                        <th className="px-2 py-2">Optimized</th>
                        <th className="px-2 py-2">Savings</th>
                        <th className="px-2 py-2">Formats</th>
                        <th className="px-2 py-2">DPR</th>
                        <th className="px-2 py-2">Flags</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => {
                        const flags = [
                            row.isOversized ? 'oversized' : null,
                            row.isDuplicate ? 'duplicate' : null,
                            row.isUnused ? 'unused' : null,
                        ].filter(Boolean) as string[];

                        return (
                            <tr
                                key={row.id}
                                className={`border-b border-[#F3EFEC] ${flags.length ? 'bg-red-50/30' : ''}`}
                            >
                                <td className="max-w-[420px] truncate px-2 py-2 font-medium text-[#2E192B]">
                                    {row.sourcePath}
                                </td>
                                <td className="px-2 py-2 text-[rgba(46,25,43,0.72)]">
                                    {row.group}
                                </td>
                                <td className="px-2 py-2 text-[rgba(46,25,43,0.72)]">
                                    {formatBytes(row.originalSize)}
                                </td>
                                <td className="px-2 py-2 text-[rgba(46,25,43,0.72)]">
                                    {formatBytes(row.optimizedSize)}
                                </td>
                                <td className="px-2 py-2 text-[#2E192B]">
                                    {row.savingsPct.toFixed(1)}%
                                </td>
                                <td className="px-2 py-2 text-[rgba(46,25,43,0.72)]">
                                    {row.formats.join(', ') || '—'}
                                </td>
                                <td className="px-2 py-2 text-[rgba(46,25,43,0.72)]">
                                    {row.dprVariants.join(', ') || '—'}
                                </td>
                                <td className="px-2 py-2 text-[rgba(46,25,43,0.72)]">
                                    {flags.join(', ') || 'ok'}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
});

export default function ObservabilityAssetsDashboard() {
    const [rows, setRows] = useState<AssetDashboardRow[]>([]);
    const [generatedAt, setGeneratedAt] = useState('');
    const [search, setSearch] = useState('');
    const [group, setGroup] = useState<AssetGroup | 'all'>('all');
    const [flag, setFlag] = useState<'all' | 'oversized' | 'duplicates' | 'unused'>('all');
    const [sort, setSort] = useState<SortMode>('savings');
    const [page, setPage] = useState(1);

    const deferredSearch = useDeferredValue(search);

    useEffect(() => {
        let mounted = true;

        void loadAssetDashboardDataset('/manifests/assets-manifest.json')
            .then((dataset) => {
                if (!mounted) return;
                setRows(dataset.rows);
                setGeneratedAt(dataset.generatedAt);
            })
            .catch(() => {
                if (!mounted) return;
                setRows([]);
                setGeneratedAt('');
            });

        return () => {
            mounted = false;
        };
    }, []);

    const filtered = useMemo(() => {
        const q = deferredSearch.trim().toLowerCase();

        const result = rows.filter((row) => {
            if (!groupMatches(row.group, group)) return false;
            if (!flagMatches(row, flag)) return false;
            if (!q) return true;

            const searchable =
                `${row.sourcePath} ${row.formats.join(' ')} ${row.dprVariants.join(' ')}`.toLowerCase();
            return searchable.includes(q);
        });

        const sorted = [...result];
        sorted.sort((a, b) => {
            if (sort === 'savings') return b.savingsPct - a.savingsPct;
            if (sort === 'original') return b.originalSize - a.originalSize;
            return b.optimizedSize - a.optimizedSize;
        });

        return sorted;
    }, [deferredSearch, flag, group, rows, sort]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    const pageRows = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return filtered.slice(start, start + PAGE_SIZE);
    }, [filtered, page]);

    const summary = useMemo(() => {
        const oversized = filtered.filter((row) => row.isOversized).length;
        const duplicates = filtered.filter((row) => row.isDuplicate).length;
        const unused = filtered.filter((row) => row.isUnused).length;
        return { oversized, duplicates, unused };
    }, [filtered]);

    return (
        <main className="space-y-6 p-4 md:p-6" aria-label="Assets observability dashboard">
            <header className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h1 className="text-lg font-semibold text-[#2E192B]">Observability Assets</h1>
                <p className="mt-1 text-xs text-[rgba(46,25,43,0.55)]">
                    Manifest: /manifests/assets-manifest.json{' '}
                    {generatedAt ? `· ${generatedAt}` : ''}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-md border border-[rgba(206,163,120,0.28)] bg-[rgba(206,163,120,0.12)] px-2 py-1 text-[rgba(46,25,43,0.72)]">
                        Oversized: {summary.oversized}
                    </span>
                    <span className="rounded-md border border-[rgba(206,163,120,0.28)] bg-[rgba(206,163,120,0.12)] px-2 py-1 text-[rgba(46,25,43,0.72)]">
                        Duplicates: {summary.duplicates}
                    </span>
                    <span className="rounded-md border border-[rgba(206,163,120,0.28)] bg-[rgba(206,163,120,0.12)] px-2 py-1 text-[rgba(46,25,43,0.72)]">
                        Unused: {summary.unused}
                    </span>
                </div>
            </header>

            <FilterBar
                search={search}
                onSearch={setSearch}
                group={group}
                onGroup={(value) => {
                    setGroup(value);
                    setPage(1);
                }}
                flag={flag}
                onFlag={(value) => {
                    setFlag(value);
                    setPage(1);
                }}
                sort={sort}
                onSort={setSort}
            />

            <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <AssetTable rows={pageRows} />
                <div className="mt-4 flex items-center justify-between text-xs text-[rgba(46,25,43,0.72)]">
                    <span>
                        Showing {(page - 1) * PAGE_SIZE + (pageRows.length ? 1 : 0)}-
                        {(page - 1) * PAGE_SIZE + pageRows.length} of {filtered.length}
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setPage((value) => Math.max(1, value - 1))}
                            className="rounded border border-[rgba(206,163,120,0.28)] bg-white/80 px-2 py-1"
                            disabled={page <= 1}
                        >
                            Prev
                        </button>
                        <span>
                            Page {page}/{totalPages}
                        </span>
                        <button
                            type="button"
                            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                            className="rounded border border-[rgba(206,163,120,0.28)] bg-white/80 px-2 py-1"
                            disabled={page >= totalPages}
                        >
                            Next
                        </button>
                    </div>
                </div>
            </section>
        </main>
    );
}
