'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, AlertTriangle, Map as MapIcon, Globe, Activity, Link2Off, FileQuestion, Languages, TrendingUp } from 'lucide-react';
import { adminApi } from '@/services/adminApi';
import type { SearchPerformanceResponse } from '@/services/adminApi/modules/seo';
import type { PanelProps } from './types';

interface OverviewCardProps {
    label: string;
    value: string;
    tone?: 'positive' | 'warning' | 'critical' | 'neutral';
    hint?: string;
    icon?: typeof CheckCircle2;
}

function OverviewCard({ label, value, tone = 'neutral', hint, icon: Icon }: OverviewCardProps) {
    const toneMap: Record<NonNullable<OverviewCardProps['tone']>, string> = {
        positive: 'border-[#C6E2C6] bg-[#F4FAF4] text-[#1D5A1D]',
        warning: 'border-[#F3DFB1] bg-[#FFF9EF] text-[#7A5100]',
        critical: 'border-[#F0C2C2] bg-[#FDF4F4] text-[#7A1515]',
        neutral: 'border-[#E2E6EA] bg-white text-[#1D1F26]',
    };
    return (
        <div className={`rounded-xl border p-4 ${toneMap[tone]}`}>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide opacity-70">
                {Icon ? <Icon className="w-3.5 h-3.5" aria-hidden /> : null}
                {label}
            </div>
            <div className="mt-1 text-2xl font-semibold">{value}</div>
            {hint ? <div className="mt-1 text-xs opacity-75">{hint}</div> : null}
        </div>
    );
}

export default function OverviewPanel({ overview, sitemap }: PanelProps) {
    const [searchPerf, setSearchPerf] = useState<SearchPerformanceResponse | null>(null);
    const [searchPerfLoading, setSearchPerfLoading] = useState(true);

    useEffect(() => {
        setSearchPerfLoading(true);
        adminApi
            .getSearchPerformance()
            .then((r) => { if (r.success && r.data) setSearchPerf(r.data); })
            .catch(() => {})
            .finally(() => setSearchPerfLoading(false));
    }, []);

    if (!overview) {
        return (
            <p className="text-sm text-[#5A6A7E]">
                No overview data available yet. Check API connectivity.
            </p>
        );
    }
    const s = overview.summary;
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <OverviewCard
                    label="Average SEO score"
                    value={`${s.averageScore}/100`}
                    tone={s.averageScore >= 80 ? 'positive' : s.averageScore >= 60 ? 'warning' : 'critical'}
                    hint={`${s.totalOverrides}/${s.expectedOverrides} override rows populated`}
                    icon={Activity}
                />
                <OverviewCard
                    label="Page coverage"
                    value={`${s.pagesCoverage}%`}
                    tone={s.pagesCoverage >= 70 ? 'positive' : s.pagesCoverage >= 40 ? 'warning' : 'critical'}
                    hint="Pillar pages with at least one locale override"
                    icon={Globe}
                />
                <OverviewCard
                    label="Missing titles / descriptions"
                    value={`${s.totalMissingTitles} / ${s.totalMissingDescriptions}`}
                    tone={
                        s.totalMissingTitles + s.totalMissingDescriptions === 0
                            ? 'positive'
                            : 'warning'
                    }
                    hint="Across procedures, staff, news, patient content"
                    icon={AlertTriangle}
                />
                <OverviewCard
                    label="Duplicate titles"
                    value={String(s.duplicateTitleCount)}
                    tone={s.duplicateTitleCount === 0 ? 'positive' : 'warning'}
                    hint="Pages sharing identical title tags"
                    icon={CheckCircle2}
                />
                <OverviewCard
                    label="Globals configured"
                    value={s.globalsConfigured ? 'Yes' : 'Not yet'}
                    tone={s.globalsConfigured ? 'positive' : 'warning'}
                    hint="Default OG image, title template, Org schema"
                    icon={Globe}
                />
                <OverviewCard
                    label="Sitemap URLs"
                    value={String(sitemap?.total ?? 0)}
                    tone="neutral"
                    hint={`${s.robotsRulesCount} robots.txt rule group${s.robotsRulesCount === 1 ? '' : 's'}`}
                    icon={MapIcon}
                />
                <OverviewCard
                    label="Broken internal links"
                    value={String(s.brokenLinks ?? 0)}
                    tone={(s.brokenLinks ?? 0) === 0 ? 'positive' : 'critical'}
                    hint="Run a link scan to refresh"
                    icon={Link2Off}
                />
                <OverviewCard
                    label="Orphan pages"
                    value={String(s.orphanPages ?? 0)}
                    tone={(s.orphanPages ?? 0) === 0 ? 'positive' : 'warning'}
                    hint="content_locations with no inbound links"
                    icon={FileQuestion}
                />
                <OverviewCard
                    label="Hreflang issues"
                    value={String(s.hreflangIssueCount ?? 0)}
                    tone={(s.hreflangIssueCount ?? 0) === 0 ? 'positive' : 'critical'}
                    hint={`${s.hreflangSourcesWithIssues ?? 0} source${(s.hreflangSourcesWithIssues ?? 0) === 1 ? '' : 's'} with alternates problems`}
                    icon={Languages}
                />
            </div>

            <div>
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">
                    Entity SEO health
                </h3>
                <div className="overflow-x-auto rounded-lg border border-[#E2E6EA]">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F4F6F8] text-[#5A6A7E] text-xs uppercase tracking-wide">
                            <tr>
                                <th className="text-left px-3 py-2">Entity</th>
                                <th className="text-right px-3 py-2">Total</th>
                                <th className="text-right px-3 py-2">Missing title</th>
                                <th className="text-right px-3 py-2">Missing description</th>
                                <th className="text-right px-3 py-2">Missing schema</th>
                                <th className="text-right px-3 py-2">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {overview.entityHealth.map((row) => {
                                const deepLink = entityHashFor(row.entity);
                                return (
                                    <tr
                                        key={row.entity}
                                        className="border-t border-[#E2E6EA] hover:bg-[#F9FAFB]"
                                    >
                                        <td className="px-3 py-2 font-medium">{formatEntity(row.entity)}</td>
                                        <td className="px-3 py-2 text-right">{row.total}</td>
                                        <td className="px-3 py-2 text-right">
                                            {row.missingTitle === 0 ? (
                                                <span className="text-[#2A7D2A]">0</span>
                                            ) : (
                                                <span className="text-[#A91F1F]">{row.missingTitle}</span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            {row.missingDescription === 0 ? (
                                                <span className="text-[#2A7D2A]">0</span>
                                            ) : (
                                                <span className="text-[#A91F1F]">{row.missingDescription}</span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            {row.missingSchema}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            {deepLink ? (
                                                <a
                                                    href={deepLink}
                                                    className="inline-flex items-center gap-1 text-[#1D5394] hover:underline"
                                                >
                                                    Manage <ArrowRight className="w-3.5 h-3.5" aria-hidden />
                                                </a>
                                            ) : (
                                                <span className="text-[#8FA0B4]">—</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {overview.duplicateTitles.length > 0 ? (
                <div>
                    <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">
                        Duplicate page titles
                    </h3>
                    <ul className="rounded-lg border border-[#F3DFB1] bg-[#FFF9EF] divide-y divide-[#F3DFB1]">
                        {overview.duplicateTitles.map((d) => (
                            <li key={d.title} className="px-4 py-2 text-sm">
                                <div className="font-medium text-[#7A5100] break-words">{d.title}</div>
                                <div className="text-xs text-[#5A6A7E] mt-0.5">
                                    {d.pages.join(', ')}
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}

            <SearchConsoleSection data={searchPerf} loading={searchPerfLoading} />

            {overview.hreflangAudit && overview.hreflangAudit.issues.length > 0 ? (
                <div>
                    <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">
                        Hreflang validator findings
                    </h3>
                    <ul className="rounded-lg border border-[#F0C2C2] bg-[#FDF4F4] divide-y divide-[#F0C2C2]">
                        {overview.hreflangAudit.issues.map((issue, index) => (
                            <li key={`${issue.sourceType}-${issue.sourceKey}-${issue.code}-${index}`} className="px-4 py-2 text-sm">
                                <div className="font-medium text-[#7A1515] break-words">{issue.sourceLabel}</div>
                                <div className="text-xs text-[#5A6A7E] mt-0.5">{issue.message}</div>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </div>
    );
}

// ─── Search Console / GA4 performance section ───────────────────────────────

function fmtCtr(ctr: number): string {
    return `${(ctr * 100).toFixed(1)}%`;
}

function fmtPos(pos: number): string {
    return pos > 0 ? pos.toFixed(1) : '—';
}

function fmtNum(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
    return String(n);
}

function positionTone(pos: number): string {
    if (pos <= 0) return 'text-[#8FA0B4]';
    if (pos <= 3) return 'text-[#2A7D2A] font-semibold';
    if (pos <= 10) return 'text-[#7A5100]';
    return 'text-[#A91F1F]';
}

function SearchConsoleSection({
    data,
    loading,
}: {
    data: SearchPerformanceResponse | null;
    loading: boolean;
}) {
    const isConfigured = data?.configured.gsc || data?.configured.ga4;

    return (
        <div>
            <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-[#1D5394]" aria-hidden />
                <h3 className="text-sm font-semibold text-[#1D1F26]">
                    Search Console performance
                    {data?.dateRange ? (
                        <span className="ml-2 text-xs font-normal text-[#8FA0B4]">
                            {data.dateRange.startDate} – {data.dateRange.endDate}
                        </span>
                    ) : null}
                </h3>
                {!loading && !isConfigured ? (
                    <span className="ml-auto text-xs text-[#8FA0B4] italic">
                        Not configured — set GOOGLE_SERVICE_ACCOUNT_KEY_JSON + GSC_SITE_URL in env
                    </span>
                ) : null}
            </div>

            {loading ? (
                <div className="h-10 flex items-center gap-2 text-sm text-[#8FA0B4]">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                    Fetching Search Console data…
                </div>
            ) : !isConfigured || !data || data.rows.length === 0 ? (
                <p className="text-xs text-[#8FA0B4] italic">
                    {isConfigured
                        ? 'No Search Console data available for the configured property.'
                        : 'Connect Google Search Console to see real impressions, CTR and position per page.'}
                </p>
            ) : (
                <div className="overflow-x-auto rounded-lg border border-[#E2E6EA]">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F4F6F8] text-[#5A6A7E] text-xs uppercase tracking-wide">
                            <tr>
                                <th className="text-left px-3 py-2">Page</th>
                                <th className="text-right px-3 py-2">Impressions</th>
                                <th className="text-right px-3 py-2">Clicks</th>
                                <th className="text-right px-3 py-2">CTR</th>
                                <th className="text-right px-3 py-2">Avg position</th>
                                {data.configured.ga4 ? (
                                    <th className="text-right px-3 py-2">Sessions</th>
                                ) : null}
                            </tr>
                        </thead>
                        <tbody>
                            {data.rows.slice(0, 15).map((row) => (
                                <tr
                                    key={row.pageKey}
                                    className="border-t border-[#E2E6EA] hover:bg-[#F9FAFB]"
                                >
                                    <td className="px-3 py-2 font-medium">{formatEntity(row.pageKey)}</td>
                                    <td className="px-3 py-2 text-right tabular-nums">
                                        {fmtNum(row.impressions)}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums">
                                        {fmtNum(row.clicks)}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums">
                                        {fmtCtr(row.ctr)}
                                    </td>
                                    <td className={`px-3 py-2 text-right tabular-nums ${positionTone(row.avgPosition)}`}>
                                        {fmtPos(row.avgPosition)}
                                    </td>
                                    {data.configured.ga4 ? (
                                        <td className="px-3 py-2 text-right tabular-nums text-[#5A6A7E]">
                                            {row.sessions !== null ? fmtNum(row.sessions) : '—'}
                                        </td>
                                    ) : null}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

function entityHashFor(entity: string): string | null {
    switch (entity) {
        case 'procedures':
            return '#procedures';
        case 'staff':
            return '#staff';
        case 'news':
            return '#news';
        case 'patient_content':
            return '#patient-content';
        case 'content_locations':
        case 'locations':
            return '#local-seo';
        default:
            return null;
    }
}

function formatEntity(entity: string): string {
    return entity
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}
