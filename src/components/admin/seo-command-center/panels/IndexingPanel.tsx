'use client';

import { useCallback, useEffect, useState } from 'react';
import {
    RefreshCw,
    Search,
    Globe,
    AlertCircle,
    CheckCircle,
    Clock,
    XCircle,
    ExternalLink,
    Loader2,
    ShieldAlert,
    FileSearch,
    FileText,
    Bot,
} from 'lucide-react';

import PageSeoEditor from '../editors/PageSeoEditor';
import type { PanelProps } from './types';
import { adminApi } from '@/services/adminApi';
import type { IndexStatusRow, IndexStatusStats } from '@/services/adminApi/modules/seo';
import { PAGE_SEO_KEYS, type PageSeoKey } from '@/lib/pageSeoOverrides';

interface IndexStatusCardProps {
    row: IndexStatusRow;
    canManage: boolean;
    onRequestIndex: (pageKey: string, url: string) => Promise<void>;
    requesting: boolean;
}

function getStatusIcon(status: IndexStatusRow['indexStatus']) {
    switch (status) {
        case 'indexed':
            return <CheckCircle className="h-5 w-5 text-green-600" />;
        case 'submitted':
            return <Clock className="h-5 w-5 text-amber-600" />;
        case 'not_indexed':
            return <XCircle className="h-5 w-5 text-red-600" />;
        case 'error':
            return <AlertCircle className="h-5 w-5 text-red-600" />;
        default:
            return <FileSearch className="h-5 w-5 text-gray-400" />;
    }
}

function getStatusBadge(status: IndexStatusRow['indexStatus']) {
    const baseClasses = 'px-2 py-0.5 rounded-full text-xs font-medium';
    switch (status) {
        case 'indexed':
            return <span className={`${baseClasses} bg-green-100 text-green-800`}>Indexed</span>;
        case 'submitted':
            return <span className={`${baseClasses} bg-amber-100 text-amber-800`}>Submitted</span>;
        case 'not_indexed':
            return <span className={`${baseClasses} bg-red-100 text-red-800`}>Not Indexed</span>;
        case 'error':
            return <span className={`${baseClasses} bg-red-100 text-red-800`}>Error</span>;
        default:
            return <span className={`${baseClasses} bg-gray-100 text-gray-600`}>Unknown</span>;
    }
}

function IndexStatusCard({ row, canManage, onRequestIndex, requesting }: IndexStatusCardProps) {
    const [expanded, setExpanded] = useState(false);

    return (
        <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
                <div className="mt-0.5">{getStatusIcon(row.indexStatus)}</div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-[#2D202C] capitalize">
                                {row.pageKey.replace(/-/g, ' ')}
                            </h4>
                            {getStatusBadge(row.indexStatus)}
                        </div>
                        <div className="flex items-center gap-1">
                            {canManage && row.indexStatus !== 'indexed' && (
                                <button
                                    onClick={() => onRequestIndex(row.pageKey, row.url)}
                                    disabled={requesting || row.indexStatus === 'submitted'}
                                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#1D5394] hover:bg-[#1D5394]/5 rounded-md transition-colors disabled:opacity-50"
                                >
                                    {requesting ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Search className="h-3.5 w-3.5" />
                                    )}
                                    Request Index
                                </button>
                            )}
                            <button
                                onClick={() => setExpanded(!expanded)}
                                className="p-1.5 text-[#5A6A7E] hover:text-[#2D202C] hover:bg-gray-100 rounded-md transition-colors"
                            >
                                <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>

                    <p className="mt-1 text-xs text-[#5A6A7E] truncate">{row.url}</p>

                    {row.coverageState && (
                        <p className="mt-1.5 text-xs text-[#8FA0B4]">
                            Coverage: <span className="text-[#5A6A7E]">{row.coverageState}</span>
                        </p>
                    )}

                    {expanded && (
                        <div className="mt-3 pt-3 border-t border-[#E2E6EA] space-y-2 text-xs">
                            <div className="grid grid-cols-2 gap-3">
                                {row.lastCrawl && (
                                    <div>
                                        <span className="text-[#8FA0B4]">Last Crawl:</span>
                                        <p className="text-[#5A6A7E]">
                                            {new Date(row.lastCrawl).toLocaleDateString()}
                                        </p>
                                    </div>
                                )}
                                {row.crawledAs && (
                                    <div>
                                        <span className="text-[#8FA0B4]">Crawled As:</span>
                                        <p className="text-[#5A6A7E]">{row.crawledAs}</p>
                                    </div>
                                )}
                                {row.robotsTxtState && (
                                    <div>
                                        <span className="text-[#8FA0B4]">Robots.txt:</span>
                                        <p className="text-[#5A6A7E]">{row.robotsTxtState}</p>
                                    </div>
                                )}
                                {row.pageFetchState && (
                                    <div>
                                        <span className="text-[#8FA0B4]">Page Fetch:</span>
                                        <p className="text-[#5A6A7E]">{row.pageFetchState}</p>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-wrap gap-2 pt-2">
                                {row.sitemapSubmitted && (
                                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">
                                        <FileText className="h-3 w-3" />
                                        In Sitemap
                                    </span>
                                )}
                                {row.googlebotBlocked && (
                                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-50 text-red-700 rounded text-xs">
                                        <ShieldAlert className="h-3 w-3" />
                                        Googlebot Blocked
                                    </span>
                                )}
                                {row.mobileUsability && (
                                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${
                                        row.mobileUsability === 'MOBILE_FRIENDLY'
                                            ? 'bg-green-50 text-green-700'
                                            : 'bg-amber-50 text-amber-700'
                                    }`}>
                                        <Bot className="h-3 w-3" />
                                        {row.mobileUsability === 'MOBILE_FRIENDLY'
                                            ? 'Mobile Friendly'
                                            : 'Mobile Issues'}
                                    </span>
                                )}
                            </div>

                            {row.richResults && row.richResults.length > 0 && (
                                <div className="pt-2">
                                    <span className="text-[#8FA0B4]">Rich Results:</span>
                                    <p className="text-[#5A6A7E]">{row.richResults.length} detected</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function StatsCard({
    label,
    value,
    icon: Icon,
    color,
}: {
    label: string;
    value: number;
    icon: React.ComponentType<{ className?: string }>;
    color: 'green' | 'amber' | 'red' | 'gray';
}) {
    const colorClasses = {
        green: 'bg-green-50 text-green-700 border-green-200',
        amber: 'bg-amber-50 text-amber-700 border-amber-200',
        red: 'bg-red-50 text-red-700 border-red-200',
        gray: 'bg-gray-50 text-gray-700 border-gray-200',
    };

    return (
        <div className={`rounded-lg border p-3 ${colorClasses[color]}`}>
            <div className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                <span className="text-xs font-medium">{label}</span>
            </div>
            <p className="mt-1 text-2xl font-bold">{value}</p>
        </div>
    );
}

export default function IndexingPanel({
    locale,
    canManage,
    setStatusMessage,
    setErrorMessage,
}: PanelProps) {
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [rows, setRows] = useState<IndexStatusRow[]>([]);
    const [stats, setStats] = useState<IndexStatusStats | null>(null);
    const [configured, setConfigured] = useState(false);
    const [requesting, setRequesting] = useState<string | null>(null);
    const [selectedPage, setSelectedPage] = useState<PageSeoKey | null>(null);

    const loadIndexStatus = useCallback(async (refresh = false) => {
        try {
            const res = await adminApi.getIndexStatus({ refresh });
            if (res.success && res.data) {
                setRows(res.data.rows ?? []);
                setStats(res.data.stats ?? null);
                setConfigured(res.data.configured);
            }
        } catch (err) {
            setErrorMessage?.(err instanceof Error ? err.message : 'Failed to load index status');
        }
    }, [setErrorMessage]);

    useEffect(() => {
        setLoading(true);
        loadIndexStatus().finally(() => setLoading(false));
    }, [loadIndexStatus]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadIndexStatus(true);
        setRefreshing(false);
        setStatusMessage?.('Index status refreshed from Google Search Console');
    };

    const handleRequestIndex = async (pageKey: string, url: string) => {
        setRequesting(pageKey);
        try {
            const res = await adminApi.requestIndexing(pageKey, url);
            if (res.success && res.data) {
                setStatusMessage?.(res.data.message);
                // Refresh the specific row
                await loadIndexStatus();
            } else {
                setErrorMessage?.(res.error || 'Failed to request indexing');
            }
        } catch (err) {
            setErrorMessage?.(err instanceof Error ? err.message : 'Request failed');
        } finally {
            setRequesting(null);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-sm text-[#5A6A7E]">
                        Google Search Console index status and coverage data. View which pages are
                        indexed, submitted, or excluded from Google&apos;s search results.
                    </p>
                    {!configured && (
                        <div className="mt-2 flex items-center gap-2 text-xs text-amber-600 bg-amber-50 px-3 py-2 rounded-md">
                            <AlertCircle className="h-4 w-4" />
                            Google Search Console not configured. Set GOOGLE_SERVICE_ACCOUNT_KEY_JSON
                            and GSC_SITE_URL environment variables to enable.
                        </div>
                    )}
                </div>
                <button
                    onClick={handleRefresh}
                    disabled={loading || refreshing}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[#1D5394] bg-[#1D5394]/5 hover:bg-[#1D5394]/10 rounded-lg transition-colors disabled:opacity-50"
                >
                    {refreshing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <RefreshCw className="h-4 w-4" />
                    )}
                    Refresh
                </button>
            </div>

            {/* Stats */}
            {stats && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <StatsCard
                        label="Total"
                        value={stats.total}
                        icon={Globe}
                        color="gray"
                    />
                    <StatsCard
                        label="Indexed"
                        value={stats.indexed}
                        icon={CheckCircle}
                        color="green"
                    />
                    <StatsCard
                        label="Submitted"
                        value={stats.submitted}
                        icon={Clock}
                        color="amber"
                    />
                    <StatsCard
                        label="Not Indexed"
                        value={stats.notIndexed}
                        icon={XCircle}
                        color="red"
                    />
                    <StatsCard
                        label="Errors"
                        value={stats.error}
                        icon={AlertCircle}
                        color="red"
                    />
                    <StatsCard
                        label="Unknown"
                        value={stats.unknown}
                        icon={FileSearch}
                        color="gray"
                    />
                </div>
            )}

            {/* Page Cards */}
            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#1D1F26]">Page Index Status</h3>
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-6 w-6 animate-spin text-[#1D5394]" />
                    </div>
                ) : rows.length === 0 ? (
                    <div className="text-center py-12 text-[#5A6A7E]">
                        <FileSearch className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No index status data available</p>
                        <p className="text-xs mt-1">
                            {configured
                                ? 'Click Refresh to fetch from Google Search Console'
                                : 'Configure GSC to see index status'}
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-3">
                        {rows.map((row) => (
                            <IndexStatusCard
                                key={row.pageKey}
                                row={row}
                                canManage={canManage}
                                onRequestIndex={handleRequestIndex}
                                requesting={requesting === row.pageKey}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Per-Page SEO Editor */}
            <div className="border-t border-[#E2E6EA] pt-6">
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-3">
                    Manual Indexing Controls
                </h3>
                <p className="text-sm text-[#5A6A7E] mb-4">
                    Configure meta robots tags, noindex rules, and canonical overrides per page.
                    These settings affect how search engines crawl and index your content.
                </p>

                {/* Page Selector */}
                <div className="mb-4">
                    <label className="block text-xs font-medium text-[#5A6A7E] mb-1.5">
                        Select Page to Edit
                    </label>
                    <select
                        value={selectedPage ?? ''}
                        onChange={(e) => setSelectedPage(e.target.value as PageSeoKey || null)}
                        className="w-full rounded-lg border border-[#E2E6EA] bg-white px-3 py-2 text-sm text-[#1D1F26] focus:border-[#1D5394] focus:outline-none"
                    >
                        <option value="">Choose a page...</option>
                        {PAGE_SEO_KEYS.map((key) => (
                            <option key={key} value={key}>
                                {key.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                            </option>
                        ))}
                    </select>
                </div>

                {selectedPage ? (
                    <PageSeoEditor
                        locale={locale}
                        canManage={canManage}
                        sections={['indexing']}
                        initialPageKey={selectedPage}
                        onStatus={setStatusMessage}
                        onError={setErrorMessage}
                    />
                ) : (
                    <div className="rounded-lg border border-dashed border-[#E2E6EA] bg-gray-50/50 p-8 text-center">
                        <ShieldAlert className="h-8 w-8 mx-auto mb-2 text-[#8FA0B4]" />
                        <p className="text-sm text-[#5A6A7E]">
                            Select a page above to configure its indexing settings
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
