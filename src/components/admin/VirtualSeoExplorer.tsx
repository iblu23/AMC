/**
 * Virtual SEO Page Explorer
 * Enterprise-grade observability UI for virtual local SEO pages
 *
 * AMC 21-System Architecture:
 * - System 9: SEO Intelligence Engine
 * - System 11: UX Polish & Microinteraction
 * - System 17: Accessibility Enforcement
 */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Search,
    Globe,
    FileSearch,
    Activity,
    Database,
    Layers,
    AlertTriangle,
    CheckCircle,
    XCircle,
    HelpCircle,
    Clock,
    Zap,
    RefreshCw,
    ChevronDown,
    ChevronRight,
    Copy,
    ExternalLink,
    Filter,
    Trash2,
    BarChart3,
    Cpu,
    LayoutGrid,
    List,
    MoreHorizontal,
    Server,
} from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import SeoQualityScoringDashboard from './SeoQualityScoringDashboard';
import type {
    VirtualSeoPageSummary,
    VirtualSeoPageDetail,
    VirtualSeoStats,
    VirtualSeoSearchFilters,
    VirtualSeoSearchResult,
    LocalSeoIndexability,
    EligibilityDecision,
} from '@/lib/virtualSeoExplorer';

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

const VIEWS = ['search', 'detail', 'stats', 'scoring'] as const;
type ViewMode = typeof VIEWS[number];
type ListViewMode = 'grid' | 'list';

const ELIGIBILITY_COLORS: Record<EligibilityDecision, string> = {
    eligible: 'bg-green-100 text-green-800 border-green-200',
    thin_content: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    missing_entity: 'bg-red-100 text-red-800 border-red-200',
    robots_blocked: 'bg-gray-100 text-gray-800 border-gray-200',
    canonical_conflict: 'bg-orange-100 text-orange-800 border-orange-200',
    not_published: 'bg-slate-100 text-slate-800 border-slate-200',
    archived: 'bg-zinc-100 text-zinc-800 border-zinc-200',
};

const ELIGIBILITY_ICONS: Record<EligibilityDecision, typeof CheckCircle> = {
    eligible: CheckCircle,
    thin_content: AlertTriangle,
    missing_entity: XCircle,
    robots_blocked: Server,
    canonical_conflict: AlertTriangle,
    not_published: HelpCircle,
    archived: Clock,
};

const INDEXABILITY_COLORS: Record<LocalSeoIndexability, string> = {
    index: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    noindex: 'bg-amber-100 text-amber-800 border-amber-200',
    not_found: 'bg-rose-100 text-rose-800 border-rose-200',
};

const LOCALES = [
    { code: 'pl', label: 'Polski', flag: '🇵🇱' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
];

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function VirtualSeoExplorer() {
    const { t } = useTranslation();
    const [viewMode, setViewMode] = useState<ViewMode>('search');
    const [listViewMode, setListViewMode] = useState<ListViewMode>('list');

    // Search state
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState<VirtualSeoSearchFilters>({});
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<VirtualSeoSearchResult | null>(null);
    const [searchError, setSearchError] = useState<string | null>(null);

    // Pagination
    const [currentPage, setCurrentPage] = useState(0);
    const PAGE_SIZE = 20;

    // Detail state
    const [selectedPage, setSelectedPage] = useState<VirtualSeoPageSummary | null>(null);
    const [pageDetail, setPageDetail] = useState<VirtualSeoPageDetail | null>(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);
    const [showDebugInfo, setShowDebugInfo] = useState(false);

    // Stats state
    const [stats, setStats] = useState<VirtualSeoStats | null>(null);
    const [isLoadingStats, setIsLoadingStats] = useState(false);

    // ============================================================================
    // SEARCH HANDLERS
    // ============================================================================

    const executeSearch = useCallback(async (offset = 0) => {
        setIsSearching(true);
        setSearchError(null);

        try {
            const response = await adminApi.searchVirtualSeoPages({
                query: searchQuery || undefined,
                filters: Object.keys(filters).length > 0 ? filters : undefined,
                limit: PAGE_SIZE,
                offset,
                includeDebug: false,
            });

            if (response.data?.data) {
                // Type assertion needed due to API response typing
                setSearchResults(response.data.data as unknown as VirtualSeoSearchResult);
                setCurrentPage(Math.floor(offset / PAGE_SIZE));
            } else {
                setSearchError('Search failed');
            }
        } catch (error) {
            setSearchError(error instanceof Error ? error.message : 'Search failed');
        } finally {
            setIsSearching(false);
        }
    }, [searchQuery, filters]);

    const handleSearchSubmit = useCallback((e: React.FormEvent) => {
        e.preventDefault();
        executeSearch(0);
    }, [executeSearch]);

    const handlePageChange = useCallback((newPage: number) => {
        executeSearch(newPage * PAGE_SIZE);
    }, [executeSearch]);

    // ============================================================================
    // DETAIL HANDLERS
    // ============================================================================

    const loadPageDetail = useCallback(async (page: VirtualSeoPageSummary) => {
        setSelectedPage(page);
        setIsLoadingDetail(true);
        setViewMode('detail');

        try {
            const response = await adminApi.resolveVirtualSeoPage({
                url: page.id.canonicalPath,
                includeDebug: showDebugInfo,
            });

            if (response.data?.data) {
                // Type assertion needed due to API response typing
                setPageDetail(response.data.data as unknown as VirtualSeoPageDetail);
            }
        } catch (error) {
            console.error('Failed to load page detail:', error);
        } finally {
            setIsLoadingDetail(false);
        }
    }, [showDebugInfo]);

    // ============================================================================
    // STATS HANDLERS
    // ============================================================================

    const loadStats = useCallback(async () => {
        setIsLoadingStats(true);
        setViewMode('stats');

        try {
            const response = await adminApi.getVirtualSeoStats();
            if (response.data?.data) {
                // Type assertion needed due to API response typing
                setStats(response.data.data as unknown as VirtualSeoStats);
            }
        } catch (error) {
            console.error('Failed to load stats:', error);
        } finally {
            setIsLoadingStats(false);
        }
    }, []);

    // ============================================================================
    // CACHE INVALIDATION
    // ============================================================================

    const handleInvalidateCache = useCallback(async () => {
        if (!confirm('Invalidate cache for all virtual SEO pages?')) return;

        try {
            await adminApi.invalidateVirtualSeoCache({
                urls: selectedPage ? [selectedPage.id.canonicalPath] : undefined,
            });
            alert('Cache invalidated successfully');
        } catch (error) {
            alert('Failed to invalidate cache');
        }
    }, [selectedPage]);

    // ============================================================================
    // RENDER HELPERS
    // ============================================================================

    const renderSearchForm = () => (
        <form onSubmit={handleSearchSubmit} className="space-y-4">
            {/* Main Search Input */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by procedure name, location, or URL..."
                    className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
                <button
                    type="submit"
                    disabled={isSearching}
                    className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                    {isSearching ? '...' : 'Search'}
                </button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-3">
                {/* Locale Filter */}
                <select
                    value={filters.locale || ''}
                    onChange={(e) => setFilters(f => ({ ...f, locale: e.target.value || undefined }))}
                    className="px-3 py-2 bg-white border border-gray-200 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                >
                    <option value="">All Locales</option>
                    {LOCALES.map(l => (
                        <option key={l.code} value={l.code}>{l.flag} {l.label}</option>
                    ))}
                </select>

                {/* Indexability Filter */}
                <select
                    value={filters.indexability || ''}
                    onChange={(e) => setFilters(f => ({ ...f, indexability: (e.target.value as LocalSeoIndexability) || undefined }))}
                    className="px-3 py-2 bg-white border border-gray-200 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                >
                    <option value="">All Indexability</option>
                    <option value="index">Index</option>
                    <option value="noindex">Noindex</option>
                    <option value="not_found">Not Found</option>
                </select>

                {/* Eligibility Filter */}
                <select
                    value={filters.eligibility || ''}
                    onChange={(e) => setFilters(f => ({ ...f, eligibility: (e.target.value as EligibilityDecision) || undefined }))}
                    className="px-3 py-2 bg-white border border-gray-200 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                >
                    <option value="">All Eligibility</option>
                    <option value="eligible">Eligible</option>
                    <option value="thin_content">Thin Content</option>
                    <option value="missing_entity">Missing Entity</option>
                    <option value="robots_blocked">Robots Blocked</option>
                    <option value="canonical_conflict">Canonical Conflict</option>
                </select>

                {/* Override Filter */}
                <select
                    value={filters.hasOverride === undefined ? '' : filters.hasOverride ? 'yes' : 'no'}
                    onChange={(e) => setFilters(f => ({
                        ...f,
                        hasOverride: e.target.value === '' ? undefined : e.target.value === 'yes'
                    }))}
                    className="px-3 py-2 bg-white border border-gray-200 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                >
                    <option value="">Any Override</option>
                    <option value="yes">Has Override</option>
                    <option value="no">No Override</option>
                </select>

                {/* Clear Filters */}
                {Object.keys(filters).length > 0 && (
                    <button
                        type="button"
                        onClick={() => setFilters({})}
                        className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800 underline"
                    >
                        Clear filters
                    </button>
                )}
            </div>
        </form>
    );

    const renderResultsList = () => {
        if (!searchResults) return null;

        const { pages, total, meta } = searchResults;
        const totalPages = Math.ceil(total / PAGE_SIZE);

        return (
            <div className="space-y-4">
                {/* Results Header */}
                <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>
                        {total.toLocaleString()} results
                        {meta.executionTimeMs > 0 && ` (${meta.executionTimeMs}ms)`}
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setListViewMode('list')}
                            className={`p-2 rounded ${listViewMode === 'list' ? 'bg-gray-100' : 'hover:bg-gray-50'}`}
                        >
                            <List className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => setListViewMode('grid')}
                            className={`p-2 rounded ${listViewMode === 'grid' ? 'bg-gray-100' : 'hover:bg-gray-50'}`}
                        >
                            <LayoutGrid className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Results Grid/List */}
                <div className={listViewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3'}>
                    {pages.map((page, index) => (
                        <PageCard
                            key={`${page.id.canonicalPath}-${index}`}
                            page={page}
                            onClick={() => loadPageDetail(page)}
                            compact={listViewMode === 'list'}
                        />
                    ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 pt-4">
                        <button
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 0}
                            className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50"
                        >
                            Previous
                        </button>
                        <span className="text-sm text-gray-600">
                            Page {currentPage + 1} of {totalPages}
                        </span>
                        <button
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage >= totalPages - 1}
                            className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50"
                        >
                            Next
                        </button>
                    </div>
                )}
            </div>
        );
    };

    const renderDetailView = () => {
        if (!selectedPage) return null;

        return (
            <div className="space-y-6">
                {/* Back Button & Actions */}
                <div className="flex items-center justify-between">
                    <button
                        onClick={() => setViewMode('search')}
                        className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800"
                    >
                        <ChevronDown className="w-4 h-4 rotate-90" />
                        Back to search
                    </button>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setShowDebugInfo(!showDebugInfo)}
                            className={`px-3 py-1.5 text-sm rounded border ${showDebugInfo ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'}`}
                        >
                            {showDebugInfo ? 'Hide Debug' : 'Show Debug'}
                        </button>
                        <button
                            onClick={handleInvalidateCache}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-amber-50 text-amber-700 border border-amber-200 rounded hover:bg-amber-100"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Invalidate Cache
                        </button>
                    </div>
                </div>

                {/* Page Header */}
                <div className="bg-white rounded-lg border p-6">
                    <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                                <EligibilityBadge decision={selectedPage.eligibility} />
                                <IndexabilityBadge indexability={selectedPage.indexability} />
                            </div>
                            <h1 className="text-xl font-semibold text-gray-900 truncate">
                                {selectedPage.title}
                            </h1>
                            <p className="text-sm text-gray-500 mt-1 truncate">
                                {selectedPage.id.canonicalPath}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                            <a
                                href={selectedPage.id.canonicalPath}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
                            >
                                <ExternalLink className="w-4 h-4" />
                            </a>
                            <button
                                onClick={() => navigator.clipboard.writeText(selectedPage.id.canonicalPath)}
                                className="p-2 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
                            >
                                <Copy className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* SEO Score */}
                    <div className="mt-4 flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500">SEO Score:</span>
                            <span className={`font-semibold ${
                                selectedPage.seoScore >= 80 ? 'text-green-600' :
                                selectedPage.seoScore >= 50 ? 'text-yellow-600' :
                                'text-red-600'
                            }`}>
                                {selectedPage.seoScore}/100
                            </span>
                        </div>
                        {selectedPage.hasAiContent && (
                            <span className="px-2 py-0.5 text-xs bg-purple-100 text-purple-800 rounded">
                                AI Content
                            </span>
                        )}
                        {selectedPage.hasOverride && (
                            <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded">
                                Override
                            </span>
                        )}
                    </div>
                </div>

                {/* Loading State */}
                {isLoadingDetail && (
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-200 border-t-blue-500 mx-auto" />
                        <p className="mt-3 text-sm text-gray-500">Loading page details...</p>
                    </div>
                )}

                {/* Page Detail Content */}
                {pageDetail && !isLoadingDetail && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Metadata Card */}
                        <div className="bg-white rounded-lg border p-6">
                            <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                                <FileSearch className="w-5 h-5 text-blue-500" />
                                Generated Metadata
                            </h2>
                            <dl className="space-y-3 text-sm">
                                <div>
                                    <dt className="text-gray-500">Title</dt>
                                    <dd className="font-medium text-gray-900">{pageDetail.metadata.title}</dd>
                                </div>
                                <div>
                                    <dt className="text-gray-500">Description</dt>
                                    <dd className="text-gray-700">{pageDetail.metadata.description}</dd>
                                </div>
                                <div>
                                    <dt className="text-gray-500">Canonical URL</dt>
                                    <dd className="font-mono text-xs text-gray-600 truncate">{pageDetail.metadata.canonicalUrl}</dd>
                                </div>
                                <div>
                                    <dt className="text-gray-500">Robots</dt>
                                    <dd className="font-mono text-xs">{pageDetail.metadata.robots}</dd>
                                </div>
                                <div>
                                    <dt className="text-gray-500">H1</dt>
                                    <dd className="font-medium">{pageDetail.metadata.h1}</dd>
                                </div>
                            </dl>
                        </div>

                        {/* Schema Card */}
                        <div className="bg-white rounded-lg border p-6">
                            <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                                <Database className="w-5 h-5 text-green-500" />
                                Generated Schema
                            </h2>
                            <div className="space-y-2">
                                {!!pageDetail.schema.medicalProcedure && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <CheckCircle className="w-4 h-4 text-green-500" />
                                        <span>MedicalProcedure</span>
                                    </div>
                                )}
                                {!!pageDetail.schema.faqPage && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <CheckCircle className="w-4 h-4 text-green-500" />
                                        <span>FAQPage ({pageDetail.page.faqs.length} FAQs)</span>
                                    </div>
                                )}
                                {!!pageDetail.schema.breadcrumbList && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <CheckCircle className="w-4 h-4 text-green-500" />
                                        <span>BreadcrumbList</span>
                                    </div>
                                )}
                                {pageDetail.schema.physicians.length > 0 && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <CheckCircle className="w-4 h-4 text-green-500" />
                                        <span>Physician ({pageDetail.schema.physicians.length})</span>
                                    </div>
                                )}
                                {pageDetail.schema.validationErrors.length > 0 && (
                                    <div className="mt-3 p-3 bg-red-50 rounded">
                                        <p className="text-sm text-red-700 font-medium">Validation Errors:</p>
                                        <ul className="mt-1 text-xs text-red-600 space-y-1">
                                            {pageDetail.schema.validationErrors.map((err, i) => (
                                                <li key={i}>{err}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Source Entities Card */}
                        <div className="bg-white rounded-lg border p-6">
                            <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                                <Layers className="w-5 h-5 text-purple-500" />
                                Source Entities
                            </h2>
                            <dl className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Procedure</span>
                                    <span className="font-mono">#{pageDetail.page.procedure?.id || 'N/A'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Location</span>
                                    <span className="font-mono">#{pageDetail.page.location?.id || 'N/A'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Content Override</span>
                                    <span className="font-mono">#{pageDetail.page.contentLocation?.id || 'None'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">FAQs</span>
                                    <span>{pageDetail.page.faqs.length}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Physicians</span>
                                    <span>{pageDetail.page.physicians.length}</span>
                                </div>
                            </dl>
                        </div>

                        {/* Cache & ISR Card */}
                        <div className="bg-white rounded-lg border p-6">
                            <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                                <Zap className="w-5 h-5 text-yellow-500" />
                                Cache & ISR
                            </h2>
                            <dl className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Cache Status</span>
                                    <span className="capitalize">{selectedPage.cacheStatus.status}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Revalidate</span>
                                    <span>{selectedPage.isrInfo.revalidateSeconds}s</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">On-Demand Revalidation</span>
                                    <span>{selectedPage.isrInfo.supportsOdr ? 'Yes' : 'No'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Sitemap Shard</span>
                                    <span>#{selectedPage.sitemapShard.assignedShard} / {selectedPage.sitemapShard.totalShards}</span>
                                </div>
                            </dl>
                        </div>

                        {/* Debug Panel */}
                        {showDebugInfo && pageDetail.debug && (
                            <div className="lg:col-span-2 bg-gray-900 rounded-lg p-6">
                                <h2 className="text-lg font-medium mb-4 text-white flex items-center gap-2">
                                    <Cpu className="w-5 h-5 text-gray-400" />
                                    Debug Information
                                </h2>

                                {/* Execution Trace */}
                                <div className="mb-6">
                                    <h3 className="text-sm font-medium text-gray-300 mb-2">Execution Trace</h3>
                                    <div className="space-y-1">
                                        {pageDetail.debug.executionTrace.steps.map((step, i) => (
                                            <div
                                                key={i}
                                                className={`flex items-center justify-between p-2 rounded text-sm ${
                                                    step.success ? 'bg-gray-800' : 'bg-red-900/30'
                                                }`}
                                            >
                                                <span className="text-gray-300">{step.step}</span>
                                                <span className="text-gray-400">{step.durationMs}ms</span>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="mt-2 text-xs text-gray-500">
                                        Total: {pageDetail.debug.executionTrace.totalTimeMs}ms
                                    </p>
                                </div>

                                {/* Warnings */}
                                {pageDetail.debug.warnings.length > 0 && (
                                    <div className="mb-6">
                                        <h3 className="text-sm font-medium text-yellow-400 mb-2">Warnings</h3>
                                        <ul className="space-y-1">
                                            {pageDetail.debug.warnings.map((warning, i) => (
                                                <li key={i} className="text-sm text-yellow-300">⚠ {warning}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Eligibility Log */}
                                <div>
                                    <h3 className="text-sm font-medium text-gray-300 mb-2">Eligibility Evaluation</h3>
                                    <p className="text-xs text-gray-400 mb-2">
                                        Decision: <span className="text-white">{pageDetail.debug.eligibilityLog.finalDecision}</span>
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    };

    const renderStatsView = () => {
        if (isLoadingStats) {
            return (
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-200 border-t-blue-500 mx-auto" />
                    <p className="mt-3 text-sm text-gray-500">Loading statistics...</p>
                </div>
            );
        }

        if (!stats) return null;

        return (
            <div className="space-y-6">
                {/* Back Button */}
                <button
                    onClick={() => setViewMode('search')}
                    className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800"
                >
                    <ChevronDown className="w-4 h-4 rotate-90" />
                    Back to search
                </button>

                {/* Overview Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <StatCard
                        label="Total Pages"
                        value={stats.totalPages.toLocaleString()}
                        icon={Globe}
                        color="blue"
                    />
                    <StatCard
                        label="Indexable"
                        value={stats.byIndexability.index.toLocaleString()}
                        icon={CheckCircle}
                        color="green"
                    />
                    <StatCard
                        label="Noindex"
                        value={stats.byIndexability.noindex.toLocaleString()}
                        icon={XCircle}
                        color="amber"
                    />
                    <StatCard
                        label="With AI Content"
                        value={stats.contentStats.aiGeneratedCount.toLocaleString()}
                        icon={Activity}
                        color="purple"
                    />
                </div>

                {/* Content Stats */}
                <div className="bg-white rounded-lg border p-6">
                    <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-blue-500" />
                        Content Quality
                    </h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center p-4 bg-gray-50 rounded">
                            <p className="text-2xl font-semibold text-gray-900">{stats.contentStats.avgWordCount}</p>
                            <p className="text-sm text-gray-500">Avg Words</p>
                        </div>
                        <div className="text-center p-4 bg-gray-50 rounded">
                            <p className="text-2xl font-semibold text-gray-900">{stats.contentStats.avgSeoScore}</p>
                            <p className="text-sm text-gray-500">Avg SEO Score</p>
                        </div>
                        <div className="text-center p-4 bg-gray-50 rounded">
                            <p className="text-2xl font-semibold text-red-600">{stats.contentStats.belowThresholdCount}</p>
                            <p className="text-sm text-gray-500">Below Threshold</p>
                        </div>
                        <div className="text-center p-4 bg-gray-50 rounded">
                            <p className="text-2xl font-semibold text-blue-600">{stats.contentStats.overrideCount}</p>
                            <p className="text-sm text-gray-500">With Override</p>
                        </div>
                    </div>
                </div>

                {/* Sitemap Stats */}
                <div className="bg-white rounded-lg border p-6">
                    <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                        <Server className="w-5 h-5 text-green-500" />
                        Sitemap & Cache
                    </h2>
                    <dl className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                            <dt className="text-gray-500">Sitemap Shards</dt>
                            <dd className="font-semibold">{stats.sitemapStats.totalShards}</dd>
                        </div>
                        <div>
                            <dt className="text-gray-500">Avg URLs per Shard</dt>
                            <dd className="font-semibold">{stats.sitemapStats.avgUrlsPerShard.toLocaleString()}</dd>
                        </div>
                        <div>
                            <dt className="text-gray-500">Cache Hit Rate</dt>
                            <dd className="font-semibold">{(stats.cacheStats.hitRate * 100).toFixed(1)}%</dd>
                        </div>
                    </dl>
                </div>
            </div>
        );
    };

    // ============================================================================
    // MAIN RENDER
    // ============================================================================

    return (
        <div className="px-4 sm:px-6 pt-10 lg:pt-6 pb-8 space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="text-2xl font-semibold text-gray-900">Virtual SEO Page Explorer</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Observability and debugging for virtual local SEO pages
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={() => setViewMode('search')}
                        className={`px-4 py-2 text-sm rounded-md ${viewMode === 'search' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                    >
                        <Search className="w-4 h-4 inline mr-1" />
                        Search
                    </button>
                    <button
                        onClick={loadStats}
                        className={`px-4 py-2 text-sm rounded-md ${viewMode === 'stats' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                    >
                        <BarChart3 className="w-4 h-4 inline mr-1" />
                        Stats
                    </button>
                    <button
                        onClick={() => setViewMode('scoring')}
                        className={`px-4 py-2 text-sm rounded-md ${viewMode === 'scoring' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                    >
                        <Cpu className="w-4 h-4 inline mr-1" />
                        Quality Scoring
                    </button>
                </div>
            </div>

            {/* View Content */}
            {viewMode === 'search' && (
                <div className="space-y-6">
                    {renderSearchForm()}
                    {searchError && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                            <p className="text-sm text-red-700">{searchError}</p>
                        </div>
                    )}
                    {renderResultsList()}
                </div>
            )}

            {viewMode === 'detail' && renderDetailView()}
            {viewMode === 'stats' && renderStatsView()}
            {viewMode === 'scoring' && <SeoQualityScoringDashboard />}
        </div>
    );
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function PageCard({ page, onClick, compact }: { page: VirtualSeoPageSummary; onClick: () => void; compact: boolean }) {
    const EligibilityIcon = ELIGIBILITY_ICONS[page.eligibility];

    return (
        <div
            onClick={onClick}
            className={`bg-white border rounded-lg p-4 cursor-pointer hover:shadow-md transition-shadow ${
                compact ? 'flex items-center gap-4' : ''
            }`}
        >
            <div className={compact ? 'flex-1 min-w-0' : ''}>
                <div className="flex items-center gap-2 mb-2">
                    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border ${ELIGIBILITY_COLORS[page.eligibility]}`}>
                        <EligibilityIcon className="w-3 h-3 mr-1" />
                        {page.eligibility}
                    </span>
                    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border ${INDEXABILITY_COLORS[page.indexability as keyof typeof INDEXABILITY_COLORS]}`}>
                        {page.indexability}
                    </span>
                </div>

                <h3 className={`font-medium text-gray-900 truncate ${compact ? 'text-sm' : ''}`}>
                    {page.title}
                </h3>

                <p className="text-xs text-gray-500 truncate mt-1">
                    {page.id.canonicalPath}
                </p>

                {!compact && (
                    <>
                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">{page.description}</p>

                        <div className="flex items-center gap-3 mt-3 text-xs text-gray-500">
                            <span>Score: {page.seoScore}</span>
                            {page.hasOverride && <span className="text-blue-600">Override</span>}
                            {page.hasAiContent && <span className="text-purple-600">AI</span>}
                            <span>Shard #{page.sitemapShard.assignedShard}</span>
                        </div>

                        {page.noindexReasons.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                                {page.noindexReasons.map((reason, i) => (
                                    <span key={i} className="px-2 py-0.5 text-xs bg-amber-50 text-amber-700 rounded">
                                        {reason}
                                    </span>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>

            <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
        </div>
    );
}

function EligibilityBadge({ decision }: { decision: EligibilityDecision }) {
    const EligibilityIcon = ELIGIBILITY_ICONS[decision];
    return (
        <span className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full border ${ELIGIBILITY_COLORS[decision]}`}>
            <EligibilityIcon className="w-3.5 h-3.5 mr-1.5" />
            {decision.replace(/_/g, ' ')}
        </span>
    );
}

function IndexabilityBadge({ indexability }: { indexability: LocalSeoIndexability }) {
    return (
        <span className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full border ${INDEXABILITY_COLORS[indexability]}`}>
            {indexability}
        </span>
    );
}

function StatCard({ label, value, icon: Icon, color }: {
    label: string;
    value: string;
    icon: typeof Globe;
    color: 'blue' | 'green' | 'amber' | 'purple';
}) {
    const colorClasses = {
        blue: 'bg-blue-50 text-blue-600',
        green: 'bg-green-50 text-green-600',
        amber: 'bg-amber-50 text-amber-600',
        purple: 'bg-purple-50 text-purple-600',
    };

    return (
        <div className="bg-white rounded-lg border p-4">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-gray-500">{label}</p>
                    <p className="text-2xl font-semibold text-gray-900 mt-1">{value}</p>
                </div>
                <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
                    <Icon className="w-5 h-5" />
                </div>
            </div>
        </div>
    );
}
