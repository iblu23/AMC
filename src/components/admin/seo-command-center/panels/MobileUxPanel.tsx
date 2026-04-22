'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Smartphone, Gauge, Activity, AlertTriangle } from 'lucide-react';
import { adminApi } from '@/services/adminApi';
import type { CoreWebVitalsResponse, CruxMetricValue, CruxRating } from '@/services/adminApi/modules/seo';
import type { PanelProps } from './types';

export default function MobileUxPanel(_props: PanelProps) {
    const [cwv, setCwv] = useState<CoreWebVitalsResponse | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        adminApi
            .getCoreWebVitals()
            .then((r) => { if (r.success && r.data) setCwv(r.data); })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="space-y-4">
            <CwvSection cwv={cwv} loading={loading} />

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#1D1F26]">External checks</h3>
                <ul className="space-y-2 text-sm">
                    <li>
                        <a
                            className="inline-flex items-center gap-1 text-[#1D5394] hover:underline"
                            href="https://pagespeed.web.dev/"
                            target="_blank"
                            rel="noreferrer"
                        >
                            Google PageSpeed Insights <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                        </a>
                        <span className="text-[#5A6A7E] ml-2">
                            Run a per-URL Lighthouse audit for mobile &amp; desktop.
                        </span>
                    </li>
                    <li>
                        <a
                            className="inline-flex items-center gap-1 text-[#1D5394] hover:underline"
                            href="https://search.google.com/test/mobile-friendly"
                            target="_blank"
                            rel="noreferrer"
                        >
                            Mobile-friendly Test <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                        </a>
                        <span className="text-[#5A6A7E] ml-2">
                            Verify the Googlebot mobile renderer.
                        </span>
                    </li>
                    <li>
                        <a
                            className="inline-flex items-center gap-1 text-[#1D5394] hover:underline"
                            href="https://search.google.com/search-console"
                            target="_blank"
                            rel="noreferrer"
                        >
                            Search Console – Core Web Vitals report <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                        </a>
                        <span className="text-[#5A6A7E] ml-2">Field-data history for 28 days.</span>
                    </li>
                </ul>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <InfoCard
                    icon={Smartphone}
                    title="Mobile-first indexing"
                    body="The platform renders responsive layouts across all viewports. Google's mobile-first indexing sees the same markup as desktop."
                />
                <InfoCard
                    icon={Gauge}
                    title="Build-time budgets"
                    body="Route-level CWV budgets are enforced at build time via Lighthouse CI. Any regression blocks the deploy."
                />
                <InfoCard
                    icon={Activity}
                    title="Real-user monitoring"
                    body="Web-Vitals are reported to the analytics pipeline; regressions surface in the performance tab within minutes."
                />
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">Platform-level safeguards</h3>
                <ul className="text-sm text-[#5A6A7E] list-disc ml-5 space-y-1">
                    <li>Next.js App Router with streaming SSR keeps TTFB low.</li>
                    <li>Images served via <span className="font-mono">next/image</span> + Vercel Image Optimisation.</li>
                    <li>Fonts loaded with <span className="font-mono">display: swap</span> to prevent CLS.</li>
                    <li>Interaction-heavy components lazy-loaded behind client boundaries.</li>
                </ul>
            </div>
        </div>
    );
}

// ─── CWV Section ──────────────────────────────────────────────────────────────

const RATING_CLASSES: Record<CruxRating, string> = {
    good: 'bg-[#E8F3E8] text-[#1D5A1D] border-[#C6E2C6]',
    needs_improvement: 'bg-[#FFF9EF] text-[#7A5100] border-[#F3DFB1]',
    poor: 'bg-[#FDF4F4] text-[#7A1515] border-[#F0C2C2]',
};

const RATING_LABELS: Record<CruxRating, string> = {
    good: 'Good',
    needs_improvement: 'Needs work',
    poor: 'Poor',
};

const METRIC_LABELS: { key: 'lcp' | 'inp' | 'cls' | 'fcp'; label: string; unit: string } [] = [
    { key: 'lcp', label: 'LCP', unit: 'ms' },
    { key: 'inp', label: 'INP', unit: 'ms' },
    { key: 'cls', label: 'CLS', unit: '' },
    { key: 'fcp', label: 'FCP', unit: 'ms' },
];

function fmtMetric(m: CruxMetricValue, unit: string): string {
    if (unit === '') return m.p75.toFixed(3);
    return `${m.p75.toLocaleString()} ms`;
}

function MetricBadge({ metric, unit }: { metric: CruxMetricValue | null; unit: string }) {
    if (!metric) return <span className="text-[#8FA0B4] text-xs">—</span>;
    return (
        <span
            className={`inline-block rounded border px-1.5 py-0.5 text-xs font-semibold ${RATING_CLASSES[metric.rating]}`}
        >
            {fmtMetric(metric, unit)} · {RATING_LABELS[metric.rating]}
        </span>
    );
}

function CwvSection({ cwv, loading }: { cwv: CoreWebVitalsResponse | null; loading: boolean }) {
    if (loading) {
        return (
            <div className="flex items-center gap-2 text-sm text-[#8FA0B4] py-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                Fetching CrUX field data…
            </div>
        );
    }

    if (!cwv?.configured) {
        return (
            <div className="rounded-lg border border-[#F3DFB1] bg-[#FFF9EF] px-4 py-3 flex items-start gap-2 text-sm text-[#7A5100]">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden />
                <span>
                    CrUX field data is not configured. Set <code className="font-mono text-xs bg-[#F3DFB1] px-1 rounded">CRUX_API_KEY</code> to see real LCP / INP / CLS per template.
                </span>
            </div>
        );
    }

    const origin = cwv.origin;
    const pages = cwv.pages;

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#1D1F26]">
                    Core Web Vitals — field data (CrUX)
                </h3>
                <span className="text-xs text-[#8FA0B4]">
                    Mobile · 28-day rolling window
                </span>
            </div>

            {origin && (
                <div className="rounded-lg border border-[#E2E6EA] bg-[#F9FAFB] p-3">
                    <p className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide mb-2">Origin average</p>
                    {origin.dataAvailable ? (
                        <div className="flex flex-wrap gap-3">
                            {METRIC_LABELS.map(({ key, label, unit }) => (
                                <div key={key} className="flex items-center gap-1.5">
                                    <span className="text-xs text-[#5A6A7E] font-medium w-8">{label}</span>
                                    <MetricBadge metric={origin[key]} unit={unit} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-[#8FA0B4] italic">Insufficient real-user data for origin.</p>
                    )}
                </div>
            )}

            {pages.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-[#E2E6EA]">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F4F6F8] text-[#5A6A7E] text-xs uppercase tracking-wide">
                            <tr>
                                <th className="text-left px-3 py-2">Template</th>
                                {METRIC_LABELS.map(({ key, label }) => (
                                    <th key={key} className="text-center px-3 py-2">{label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {pages.map((page) => (
                                <tr key={page.pageKey} className="border-t border-[#E2E6EA] hover:bg-[#F9FAFB]">
                                    <td className="px-3 py-2 font-medium capitalize">
                                        {page.pageKey === 'home' ? 'Home' : page.pageKey}
                                    </td>
                                    {METRIC_LABELS.map(({ key, unit }) => (
                                        <td key={key} className="px-3 py-2 text-center">
                                            {page.dataAvailable ? (
                                                <MetricBadge metric={page[key]} unit={unit} />
                                            ) : (
                                                <span className="text-[#8FA0B4] text-xs italic">No data</span>
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

function InfoCard({
    icon: Icon,
    title,
    body,
}: {
    icon: typeof Smartphone;
    title: string;
    body: string;
}) {
    return (
        <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
            <div className="flex items-center gap-2 text-[#1D5394]">
                <Icon className="w-4 h-4" aria-hidden />
                <span className="text-sm font-semibold">{title}</span>
            </div>
            <p className="text-xs text-[#5A6A7E] mt-1 leading-relaxed">{body}</p>
        </div>
    );
}
