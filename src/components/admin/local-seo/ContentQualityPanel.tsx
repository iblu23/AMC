import { RefreshCw, Sparkles } from 'lucide-react';
import type { SeoQaData } from '@/services/adminApi';

interface ContentQualityPanelProps {
    seoQa: SeoQaData | null;
    seoQaLoading: boolean;
    seoQaRefreshing: boolean;
    seoQaError: string | null;
    seoQaIncludeSsr: boolean;
    total: number;
    publishedCount: number;
    pendingReviewCount: number;
    totalPageViews: number;
    onToggleIncludeSsr: (checked: boolean) => void;
    onSync: () => void;
    onFullRefresh: () => void;
}

export default function ContentQualityPanel({
    seoQa,
    seoQaLoading,
    seoQaRefreshing,
    seoQaError,
    seoQaIncludeSsr,
    total,
    publishedCount,
    pendingReviewCount,
    totalPageViews,
    onToggleIncludeSsr,
    onSync,
    onFullRefresh,
}: ContentQualityPanelProps) {
    return (
        <>
            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white via-white to-[#FAFBFD] p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                    <div>
                        <h3 className="text-sm font-semibold text-[#2D202C] tracking-wide">
                            Location-Based SEO QA Dashboard
                        </h3>
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            Validation for location landing pages: SSR metadata, crawl/index status,
                            rankings, duplicate risk, and AI traffic insights.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-2 text-xs text-[#5A6A7E] px-3 py-2 border border-[#E8E3E1] rounded-full bg-white">
                            <input
                                type="checkbox"
                                checked={seoQaIncludeSsr}
                                onChange={(event) => onToggleIncludeSsr(event.target.checked)}
                            />
                            SSR checks
                        </label>
                        <button
                            onClick={onSync}
                            disabled={seoQaLoading || seoQaRefreshing}
                            className="px-3.5 py-2 rounded-full border border-[#E8E3E1] bg-white text-sm text-[#5A6A7E] inline-flex items-center gap-2 disabled:opacity-60 hover:bg-[#F0E8EF]/40 transition-colors"
                        >
                            <RefreshCw
                                className={`w-4 h-4 ${seoQaRefreshing ? 'animate-spin' : ''}`}
                            />
                            Sync
                        </button>
                        <button
                            onClick={onFullRefresh}
                            disabled={seoQaLoading || seoQaRefreshing}
                            className="px-3.5 py-2 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-sm text-[#2D202C] inline-flex items-center gap-2 disabled:opacity-60 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                        >
                            <Sparkles className="w-4 h-4 text-[#CEA277]" />
                            Full Refresh
                        </button>
                    </div>
                </div>

                {seoQaLoading && !seoQa ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#8FA0B4]">
                        <RefreshCw className="w-4 h-4 animate-spin" /> Loading SEO QA metrics…
                    </div>
                ) : null}

                {seoQaError ? <p className="text-sm text-red-600 mb-3">{seoQaError}</p> : null}

                {seoQa ? (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-5">
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <p className="text-xs uppercase tracking-wide text-[#8FA0B4]">
                                    Tracked Pages
                                </p>
                                <p className="text-2xl font-bold text-[#2D202C] mt-1">
                                    {Number(seoQa.totals.trackedPages ?? 0).toLocaleString()}
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <p className="text-xs uppercase tracking-wide text-[#8FA0B4]">
                                    Indexed Pages
                                </p>
                                <p className="text-2xl font-bold text-[#2D202C] mt-1">
                                    {Number(seoQa.totals.indexedPages ?? 0).toLocaleString()}
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <p className="text-xs uppercase tracking-wide text-[#8FA0B4]">
                                    SSR Metadata Pass
                                </p>
                                <p className="text-2xl font-bold text-[#2D202C] mt-1">
                                    {seoQa.totals.ssrPassRate}%
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <p className="text-xs uppercase tracking-wide text-[#8FA0B4]">
                                    Avg Position
                                </p>
                                <p className="text-2xl font-bold text-[#2D202C] mt-1">
                                    {seoQa.totals.averagePosition.toFixed(2)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#E8E3E1] bg-white/70 p-4">
                                <p className="text-xs uppercase tracking-wide text-[#8FA0B4]">
                                    Citation Consistency
                                </p>
                                <p
                                    className={`text-2xl font-bold mt-1 ${
                                        seoQa.totals.citationConsistencyScore == null
                                            ? 'text-[#8FA0B4]'
                                            : seoQa.totals.citationConsistencyScore >= 80
                                              ? 'text-emerald-600'
                                              : seoQa.totals.citationConsistencyScore >= 50
                                                ? 'text-amber-600'
                                                : 'text-red-600'
                                    }`}
                                >
                                    {seoQa.totals.citationConsistencyScore != null
                                        ? `${seoQa.totals.citationConsistencyScore}%`
                                        : '—'}
                                </p>
                            </div>
                        </div>
                    </>
                ) : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white to-[#FAFBFD] p-4 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4]">
                        Total Pages
                    </p>
                    <p className="text-2xl font-bold text-[#2D202C] mt-1">{total}</p>
                </div>
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white to-[#FAFBFD] p-4 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4]">
                        Published
                    </p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">{publishedCount}</p>
                </div>
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white to-[#FAFBFD] p-4 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4]">
                        Needs Review
                    </p>
                    <p className="text-2xl font-bold text-amber-600 mt-1">{pendingReviewCount}</p>
                </div>
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-gradient-to-br from-white to-[#FAFBFD] p-4 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-[#8FA0B4]">
                        Page Views
                    </p>
                    <p className="text-2xl font-bold text-[#1D5394] mt-1">
                        {totalPageViews.toLocaleString()}
                    </p>
                </div>
            </div>
        </>
    );
}
