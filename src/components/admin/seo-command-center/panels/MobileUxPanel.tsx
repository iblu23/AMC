'use client';

import { useEffect, useRef, useState } from 'react';
import {
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    Gauge,
    Info,
    Save,
    ShieldAlert,
    Smartphone,
    XCircle,
    Zap,
} from 'lucide-react';
import { adminApi } from '@/services/adminApi';
import type {
    CoreWebVitalsResponse,
    CruxMetricValue,
    CruxRating,
    CwvBudgetReport,
    MobileUsabilityResponse,
    MobileUxConfig,
} from '@/services/adminApi/modules/seo';
import type { PanelProps } from './types';

type DataTab = 'field' | 'lab';

export default function MobileUxPanel({ canManage, setStatusMessage, setErrorMessage }: PanelProps) {
    const [dataTab, setDataTab] = useState<DataTab>('field');

    const [cwv, setCwv] = useState<CoreWebVitalsResponse | null>(null);
    const [cwvLoading, setCwvLoading] = useState(true);

    const [mobileUsability, setMobileUsability] = useState<MobileUsabilityResponse | null>(null);
    const [mobileLoading, setMobileLoading] = useState(true);

    const [budgets, setBudgets] = useState<CwvBudgetReport | null>(null);
    const [budgetsLoading, setBudgetsLoading] = useState(true);

    const [uxConfig, setUxConfig] = useState<MobileUxConfig | null>(null);
    const [uxConfigLoading, setUxConfigLoading] = useState(true);
    const [uxConfigSaving, setUxConfigSaving] = useState(false);
    const [uxConfigOpen, setUxConfigOpen] = useState(false);

    useEffect(() => {
        setCwvLoading(true);
        adminApi.getCoreWebVitals()
            .then((r) => { if (r.success && r.data) setCwv(r.data); })
            .catch(() => {})
            .finally(() => setCwvLoading(false));

        setMobileLoading(true);
        adminApi.getMobileUsability()
            .then((r) => { if (r.success && r.data) setMobileUsability(r.data); })
            .catch(() => {})
            .finally(() => setMobileLoading(false));

        setBudgetsLoading(true);
        adminApi.getCwvBudgets()
            .then((r) => { if (r.success && r.data) setBudgets(r.data); })
            .catch(() => {})
            .finally(() => setBudgetsLoading(false));

        if (canManage) {
            setUxConfigLoading(true);
            adminApi.getMobileUxConfig()
                .then((r) => { if (r.success && r.data) setUxConfig(r.data.config); })
                .catch(() => {})
                .finally(() => setUxConfigLoading(false));
        }
    }, [canManage]);

    async function handleSaveUxConfig() {
        if (!uxConfig) return;
        setUxConfigSaving(true);
        try {
            const r = await adminApi.saveMobileUxConfig(uxConfig);
            if (r.success && r.data) {
                setUxConfig(r.data.config);
                setStatusMessage('Mobile & UX defaults saved.');
            } else {
                setErrorMessage('Failed to save Mobile & UX defaults.');
            }
        } catch {
            setErrorMessage('Failed to save Mobile & UX defaults.');
        } finally {
            setUxConfigSaving(false);
        }
    }

    return (
        <div className="space-y-5">
            {/* ── Field vs Lab tabs ─────────────────────────────────── */}
            <div className="flex gap-1 border-b border-[#E2E6EA]">
                <TabButton active={dataTab === 'field'} onClick={() => setDataTab('field')}>
                    Field data <span className="text-[#8FA0B4] font-normal">(CrUX · real users)</span>
                </TabButton>
                <TabButton active={dataTab === 'lab'} onClick={() => setDataTab('lab')}>
                    Lab data <span className="text-[#8FA0B4] font-normal">(Lighthouse CI)</span>
                </TabButton>
            </div>

            {/* ── Field tab ─────────────────────────────────────────── */}
            {dataTab === 'field' && (
                <CwvFieldSection cwv={cwv} loading={cwvLoading} />
            )}

            {/* ── Lab tab ───────────────────────────────────────────── */}
            {dataTab === 'lab' && (
                <LabSection budgets={budgets} loading={budgetsLoading} />
            )}

            {/* ── Mobile usability (always visible) ────────────────── */}
            <MobileUsabilitySection data={mobileUsability} loading={mobileLoading} />

            {/* ── Site defaults editor (canManage-gated) ────────────── */}
            {canManage && (
                <SiteDefaultsEditor
                    config={uxConfig}
                    loading={uxConfigLoading}
                    saving={uxConfigSaving}
                    open={uxConfigOpen}
                    onToggle={() => setUxConfigOpen((v) => !v)}
                    onChange={setUxConfig}
                    onSave={handleSaveUxConfig}
                />
            )}

            {/* ── INP RUM recommendation ────────────────────────────── */}
            <InpRumRecommendation />

            {/* ── External links ────────────────────────────────────── */}
            <ExternalLinksCard />
        </div>
    );
}

// ─── Tab Button ───────────────────────────────────────────────────────────────

function TabButton({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                active
                    ? 'border-[#1D5394] text-[#1D5394]'
                    : 'border-transparent text-[#5A6A7E] hover:text-[#1D1F26]'
            }`}
        >
            {children}
        </button>
    );
}

// ─── CWV rating helpers ───────────────────────────────────────────────────────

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

const HISTOGRAM_COLORS: Record<CruxRating, string> = {
    good: 'bg-[#4CAF50]',
    needs_improvement: 'bg-[#FF9800]',
    poor: 'bg-[#F44336]',
};

type MetricKey = 'lcp' | 'inp' | 'cls' | 'fcp';

const METRIC_LABELS: { key: MetricKey; label: string; unit: string; tooltip: string }[] = [
    { key: 'lcp', label: 'LCP', unit: 'ms', tooltip: 'Largest Contentful Paint — time until largest visible element loads' },
    { key: 'inp', label: 'INP', unit: 'ms', tooltip: 'Interaction to Next Paint — replaces FID as of March 2024; measures full interaction latency' },
    { key: 'cls', label: 'CLS', unit: '', tooltip: 'Cumulative Layout Shift — measures unexpected layout movement' },
    { key: 'fcp', label: 'FCP', unit: 'ms', tooltip: 'First Contentful Paint — time until first text or image is painted' },
];

const PAGE_TEMPLATE_GROUP: Record<string, string> = {
    home: 'Core',
    kontakt: 'Core',
    zespol: 'Core',
    cennik: 'Core',
    zabiegi: 'Procedure',
    aktualnosci: 'Blog',
    galeria: 'Core',
    'nasze-centrum': 'Core',
    konsultacja: 'Core',
    rezerwacja: 'Core',
};

function templateGroup(pageKey: string): string {
    return PAGE_TEMPLATE_GROUP[pageKey] ?? 'Other';
}

function fmtMetric(m: CruxMetricValue, unit: string): string {
    if (unit === '') return m.p75.toFixed(3);
    return `${m.p75.toLocaleString()} ms`;
}

function MetricBadge({ metric, unit }: { metric: CruxMetricValue | null; unit: string }) {
    if (!metric) return <span className="text-[#8FA0B4] text-xs">—</span>;
    return (
        <span className={`inline-block rounded border px-1.5 py-0.5 text-xs font-semibold ${RATING_CLASSES[metric.rating]}`}>
            {fmtMetric(metric, unit)} · {RATING_LABELS[metric.rating]}
        </span>
    );
}

function HistogramBars({ metric }: { metric: CruxMetricValue }) {
    const bins: { rating: CruxRating; label: string }[] = [
        { rating: 'good', label: 'Good' },
        { rating: 'needs_improvement', label: 'Needs work' },
        { rating: 'poor', label: 'Poor' },
    ];
    const densities = metric.histogram.map((b) => b.density);
    return (
        <div className="flex gap-0.5 mt-1 h-1.5 w-full rounded overflow-hidden">
            {densities.map((d, i) => (
                <div
                    key={i}
                    className={`${HISTOGRAM_COLORS[bins[i]?.rating ?? 'poor']} rounded-sm`}
                    style={{ width: `${(d * 100).toFixed(1)}%` }}
                    title={`${bins[i]?.label}: ${(d * 100).toFixed(0)}%`}
                />
            ))}
        </div>
    );
}

// ─── Field Data Section ───────────────────────────────────────────────────────

function CwvFieldSection({
    cwv,
    loading,
}: {
    cwv: CoreWebVitalsResponse | null;
    loading: boolean;
}) {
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
                    CrUX field data is not configured. Set{' '}
                    <code className="font-mono text-xs bg-[#F3DFB1] px-1 rounded">CRUX_API_KEY</code>{' '}
                    to see real LCP / INP / CLS per template.
                </span>
            </div>
        );
    }

    const origin = cwv.origin;
    const pages = cwv.pages;

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#1D1F26]">Core Web Vitals — field data (CrUX)</h3>
                    <Tooltip text="CrUX = Chrome User Experience Report. Real-user 75th-percentile data from Chrome users over the last 28 days." />
                </div>
                <span className="text-xs text-[#8FA0B4]">Mobile · 28-day rolling window</span>
            </div>

            {origin && (
                <div className="rounded-lg border border-[#E2E6EA] bg-[#F9FAFB] p-3">
                    <p className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide mb-2">Origin average</p>
                    {origin.dataAvailable ? (
                        <div className="flex flex-wrap gap-4">
                            {METRIC_LABELS.map(({ key, label, unit, tooltip }) => (
                                <div key={key} className="min-w-[100px]">
                                    <div className="flex items-center gap-1 mb-0.5">
                                        <span className="text-xs text-[#5A6A7E] font-medium">{label}</span>
                                        <Tooltip text={tooltip} />
                                    </div>
                                    <MetricBadge metric={origin[key]} unit={unit} />
                                    {origin[key] && <HistogramBars metric={origin[key]!} />}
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
                                <th className="text-left px-3 py-2">Group</th>
                                {METRIC_LABELS.map(({ key, label, tooltip }) => (
                                    <th key={key} className="text-center px-3 py-2">
                                        <span className="inline-flex items-center gap-1">
                                            {label}
                                            <Tooltip text={tooltip} />
                                        </span>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {pages.map((page) => (
                                <tr key={page.pageKey} className="border-t border-[#E2E6EA] hover:bg-[#F9FAFB]">
                                    <td className="px-3 py-2 font-medium capitalize">
                                        {page.pageKey === 'home' ? 'Home' : page.pageKey}
                                    </td>
                                    <td className="px-3 py-2">
                                        <span className="text-xs bg-[#EEF1F5] text-[#5A6A7E] px-1.5 py-0.5 rounded">
                                            {templateGroup(page.pageKey)}
                                        </span>
                                    </td>
                                    {METRIC_LABELS.map(({ key, unit }) => (
                                        <td key={key} className="px-3 py-2 text-center">
                                            {page.dataAvailable ? (
                                                <div>
                                                    <MetricBadge metric={page[key]} unit={unit} />
                                                    {page[key] && <HistogramBars metric={page[key]!} />}
                                                </div>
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

// ─── Lab Data Section ─────────────────────────────────────────────────────────

const AUDIT_LABELS: Record<string, string> = {
    'largest-contentful-paint': 'LCP',
    'interaction-to-next-paint': 'INP',
    'cumulative-layout-shift': 'CLS',
    'first-contentful-paint': 'FCP',
    'total-blocking-time': 'TBT',
    'server-response-time': 'TTFB',
};

function LabSection({ budgets, loading }: { budgets: CwvBudgetReport | null; loading: boolean }) {
    if (loading) {
        return (
            <div className="flex items-center gap-2 text-sm text-[#8FA0B4] py-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                Loading Lighthouse CI budgets…
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[#1D1F26]">Lighthouse CI — lab data</h3>
                <Tooltip text="Lab data is synthetic: Lighthouse runs in a controlled environment. It may differ from CrUX field data because it doesn't reflect real network / device diversity." />
            </div>

            {budgets?.budgets && (
                <div className="rounded-lg border border-[#E2E6EA] bg-[#F9FAFB] p-3">
                    <p className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide mb-2">
                        Budget thresholds — <span className="font-mono">lighthouserc.json</span>
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs">
                        {budgets.budgets.lcpMs && <BudgetChip label="LCP" threshold={`≤ ${budgets.budgets.lcpMs} ms`} />}
                        {budgets.budgets.inpMs && <BudgetChip label="INP" threshold={`≤ ${budgets.budgets.inpMs} ms`} />}
                        {budgets.budgets.cls && <BudgetChip label="CLS" threshold={`≤ ${budgets.budgets.cls}`} />}
                        {budgets.budgets.fcpMs && <BudgetChip label="FCP" threshold={`≤ ${budgets.budgets.fcpMs} ms`} />}
                        {budgets.budgets.tbtMs && <BudgetChip label="TBT" threshold={`≤ ${budgets.budgets.tbtMs} ms`} />}
                        {budgets.budgets.ttfbMs && <BudgetChip label="TTFB" threshold={`≤ ${budgets.budgets.ttfbMs} ms`} />}
                    </div>
                </div>
            )}

            {budgets?.hasLastRun && budgets.lastRun.length > 0 ? (
                <div className="overflow-x-auto rounded-lg border border-[#E2E6EA]">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F4F6F8] text-[#5A6A7E] text-xs uppercase tracking-wide">
                            <tr>
                                <th className="text-left px-3 py-2">Metric</th>
                                <th className="text-center px-3 py-2">Budget</th>
                                <th className="text-center px-3 py-2">Actual</th>
                                <th className="text-center px-3 py-2">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {budgets.lastRun.map((r) => (
                                <tr key={r.auditId} className="border-t border-[#E2E6EA] hover:bg-[#F9FAFB]">
                                    <td className="px-3 py-2 font-medium">
                                        {AUDIT_LABELS[r.auditId] ?? r.auditTitle}
                                    </td>
                                    <td className="px-3 py-2 text-center text-[#5A6A7E] font-mono text-xs">
                                        {r.auditId === 'cumulative-layout-shift' ? r.expected.toFixed(3) : r.expected}
                                    </td>
                                    <td className="px-3 py-2 text-center font-mono text-xs">
                                        <span className={r.passed ? 'text-[#2A7D2A]' : 'text-[#A91F1F]'}>
                                            {r.auditId === 'cumulative-layout-shift' ? r.actual.toFixed(3) : r.actual.toFixed(0)}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2 text-center">
                                        {r.passed ? (
                                            <CheckCircle2 className="w-4 h-4 text-[#2A7D2A] inline-block" aria-label="Pass" />
                                        ) : (
                                            <XCircle className="w-4 h-4 text-[#A91F1F] inline-block" aria-label="Fail" />
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {budgets.lastRun[0]?.url && (
                        <p className="text-xs text-[#8FA0B4] px-3 py-1.5 border-t border-[#E2E6EA]">
                            Last run: <span className="font-mono">{budgets.lastRun[0].url}</span>
                        </p>
                    )}
                </div>
            ) : (
                <div className="rounded-lg border border-[#E2E6EA] bg-white px-4 py-3 text-xs text-[#8FA0B4] italic">
                    No recent Lighthouse CI run found in <span className="font-mono">.lighthouseci/assertion-results.json</span>.
                    Run <span className="font-mono">npx lhci autorun</span> locally or trigger CI to populate this view.
                </div>
            )}
        </div>
    );
}

function BudgetChip({ label, threshold }: { label: string; threshold: string }) {
    return (
        <span className="inline-flex items-center gap-1 bg-[#EEF1F5] text-[#1D1F26] px-2 py-0.5 rounded font-mono">
            <span className="font-semibold">{label}</span> {threshold}
        </span>
    );
}

// ─── Mobile Usability Section ─────────────────────────────────────────────────

const VERDICT_CONFIG: Record<string, { label: string; cls: string; icon: typeof CheckCircle2 }> = {
    MOBILE_FRIENDLY: {
        label: 'Mobile-friendly',
        cls: 'bg-[#E8F3E8] text-[#1D5A1D] border-[#C6E2C6]',
        icon: CheckCircle2,
    },
    NOT_MOBILE_FRIENDLY: {
        label: 'Not mobile-friendly',
        cls: 'bg-[#FDF4F4] text-[#7A1515] border-[#F0C2C2]',
        icon: XCircle,
    },
    VERDICT_UNSPECIFIED: {
        label: 'Unverified',
        cls: 'bg-[#F4F6F8] text-[#5A6A7E] border-[#E2E6EA]',
        icon: ShieldAlert,
    },
};

const ISSUE_TYPE_LABELS: Record<string, string> = {
    TAP_TARGETS_TOO_CLOSE: 'Tap targets too close',
    SIZE_CONTENT_TO_VIEWPORT: 'Content wider than viewport',
    CONFIGURE_VIEWPORT: 'Viewport not configured',
    FIXED_WIDTH_VIEWPORT: 'Fixed-width viewport',
    USE_LEGIBLE_FONT_SIZES: 'Font sizes too small',
    USES_INCOMPATIBLE_PLUGINS: 'Incompatible plugins (Flash etc.)',
};

function MobileUsabilitySection({
    data,
    loading,
}: {
    data: MobileUsabilityResponse | null;
    loading: boolean;
}) {
    return (
        <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
            <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#1D5394]" aria-hidden />
                <h3 className="text-sm font-semibold text-[#1D1F26]">Mobile usability — Google Search Console</h3>
                <Tooltip text="Live data from the GSC URL Inspection API. Checks tap target sizes, viewport config, content overflow, intrusive interstitials, and more." />
            </div>

            {loading && (
                <div className="flex items-center gap-2 text-sm text-[#8FA0B4]">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                    Checking pages via GSC…
                </div>
            )}

            {!loading && !data?.configured && (
                <div className="rounded border border-[#F3DFB1] bg-[#FFF9EF] px-3 py-2 flex items-start gap-2 text-xs text-[#7A5100]">
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden />
                    <span>
                        GSC not configured. Set <code className="font-mono bg-[#F3DFB1] px-1 rounded">GOOGLE_SERVICE_ACCOUNT_KEY_JSON</code>{' '}
                        and <code className="font-mono bg-[#F3DFB1] px-1 rounded">GSC_SITE_URL</code> to enable live checks.
                    </span>
                </div>
            )}

            {!loading && data?.configured && data.rows.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-[#E2E6EA]">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F4F6F8] text-[#5A6A7E] text-xs uppercase tracking-wide">
                            <tr>
                                <th className="text-left px-3 py-2">Page</th>
                                <th className="text-center px-3 py-2">Verdict</th>
                                <th className="text-left px-3 py-2">Issues</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.rows.map((row) => {
                                const vc = VERDICT_CONFIG[row.verdict] ?? VERDICT_CONFIG.VERDICT_UNSPECIFIED;
                                const VIcon = vc.icon;
                                return (
                                    <tr key={row.pageKey} className="border-t border-[#E2E6EA] hover:bg-[#F9FAFB] align-top">
                                        <td className="px-3 py-2 font-medium capitalize">{row.pageKey === 'home' ? 'Home' : row.pageKey}</td>
                                        <td className="px-3 py-2 text-center">
                                            <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs font-semibold ${vc.cls}`}>
                                                <VIcon className="w-3 h-3" aria-hidden />
                                                {vc.label}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2">
                                            {row.issues.length === 0 ? (
                                                <span className="text-xs text-[#8FA0B4]">None</span>
                                            ) : (
                                                <ul className="space-y-0.5">
                                                    {row.issues.map((issue, i) => (
                                                        <li key={i} className="text-xs flex items-start gap-1">
                                                            <span className={`mt-0.5 flex-shrink-0 ${issue.severity === 'ERROR' ? 'text-[#A91F1F]' : 'text-[#7A5100]'}`}>
                                                                {issue.severity === 'ERROR' ? '✕' : '⚠'}
                                                            </span>
                                                            <span className="text-[#1D1F26]">
                                                                {ISSUE_TYPE_LABELS[issue.issueType] ?? issue.issueType}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

// ─── Site Defaults Editor ─────────────────────────────────────────────────────

const LAZY_OPTIONS: { value: string; label: string }[] = [
    { value: 'eager', label: 'eager — load immediately' },
    { value: 'lazy', label: 'lazy — load on scroll' },
    { value: 'auto', label: 'auto — browser decides' },
];

function SiteDefaultsEditor({
    config,
    loading,
    saving,
    open,
    onToggle,
    onChange,
    onSave,
}: {
    config: MobileUxConfig | null;
    loading: boolean;
    saving: boolean;
    open: boolean;
    onToggle: () => void;
    onChange: (c: MobileUxConfig) => void;
    onSave: () => void;
}) {
    const firstInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) firstInputRef.current?.focus();
    }, [open]);

    return (
        <div className="rounded-lg border border-[#E2E6EA] bg-white overflow-hidden">
            <button
                type="button"
                onClick={onToggle}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-[#1D1F26] hover:bg-[#F9FAFB] transition-colors"
                aria-expanded={open}
            >
                <span className="flex items-center gap-2">
                    <Gauge className="w-4 h-4 text-[#1D5394]" aria-hidden />
                    Site-wide mobile defaults
                    <span className="text-xs font-normal text-[#5A6A7E]">viewport, font sizes, lazy-load policy</span>
                </span>
                {open ? <ChevronUp className="w-4 h-4 text-[#5A6A7E]" aria-hidden /> : <ChevronDown className="w-4 h-4 text-[#5A6A7E]" aria-hidden />}
            </button>

            {open && (
                <div className="px-4 pb-4 space-y-4 border-t border-[#E2E6EA]">
                    {loading && (
                        <div className="flex items-center gap-2 text-sm text-[#8FA0B4] pt-3">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                            Loading config…
                        </div>
                    )}

                    {!loading && config && (
                        <>
                            <div className="pt-3">
                                <label className="block text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide mb-1">
                                    Viewport meta content
                                </label>
                                <input
                                    ref={firstInputRef}
                                    type="text"
                                    className="w-full border border-[#E2E6EA] rounded px-3 py-1.5 text-sm font-mono focus:outline-none focus:border-[#1D5394]"
                                    value={config.viewportContent}
                                    onChange={(e) => onChange({ ...config, viewportContent: e.target.value })}
                                />
                                <p className="text-xs text-[#8FA0B4] mt-1">
                                    Stored in <code className="font-mono">site_settings.mobile_ux_config</code>. Wire into layout for automatic injection.
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide mb-2">Base font size (px) per breakpoint</p>
                                <div className="grid grid-cols-3 gap-3">
                                    {(['sm', 'md', 'lg'] as const).map((bp) => (
                                        <div key={bp}>
                                            <label className="block text-xs text-[#5A6A7E] mb-1 capitalize">{bp} (&ge;{bp === 'sm' ? '0' : bp === 'md' ? '768' : '1024'}px)</label>
                                            <input
                                                type="number"
                                                min={10}
                                                max={32}
                                                className="w-full border border-[#E2E6EA] rounded px-2 py-1 text-sm text-center font-mono focus:outline-none focus:border-[#1D5394]"
                                                value={config.baseFontSizes[bp]}
                                                onChange={(e) =>
                                                    onChange({
                                                        ...config,
                                                        baseFontSizes: {
                                                            ...config.baseFontSizes,
                                                            [bp]: Number(e.target.value),
                                                        },
                                                    })
                                                }
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <p className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide mb-2">Image lazy-load policy</p>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    {(
                                        [
                                            { key: 'aboveFold' as const, label: 'Above fold' },
                                            { key: 'belowFold' as const, label: 'Below fold' },
                                            { key: 'hero' as const, label: 'Hero image' },
                                        ] as const
                                    ).map(({ key, label }) => (
                                        <div key={key}>
                                            <label className="block text-xs text-[#5A6A7E] mb-1">{label}</label>
                                            <select
                                                className="w-full border border-[#E2E6EA] rounded px-2 py-1 text-sm focus:outline-none focus:border-[#1D5394] bg-white"
                                                value={config.lazyLoad[key]}
                                                onChange={(e) =>
                                                    onChange({
                                                        ...config,
                                                        lazyLoad: {
                                                            ...config.lazyLoad,
                                                            [key]: e.target.value,
                                                        },
                                                    })
                                                }
                                            >
                                                {LAZY_OPTIONS.map((o) => (
                                                    <option key={o.value} value={o.value}>{o.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-1">
                                {config.updatedAt && (
                                    <span className="text-xs text-[#8FA0B4]">
                                        Last saved: {new Date(config.updatedAt).toLocaleString()}
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={onSave}
                                    disabled={saving}
                                    className="ml-auto flex items-center gap-1.5 bg-[#1D5394] hover:bg-[#174480] disabled:opacity-50 text-white text-sm px-3 py-1.5 rounded transition-colors"
                                >
                                    <Save className="w-3.5 h-3.5" aria-hidden />
                                    {saving ? 'Saving…' : 'Save defaults'}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

// ─── INP RUM Recommendation ───────────────────────────────────────────────────

const RUM_SNIPPET = `// src/instrumentation-client.ts
import { onINP } from 'web-vitals/attribution';

onINP(({ value, attribution }) => {
  const el = attribution.interactionTarget ?? 'unknown';
  navigator.sendBeacon('/api/analytics/rum', JSON.stringify({
    metric: 'INP', value, element: el,
    path: location.pathname, ts: Date.now(),
  }));
});`;

function InpRumRecommendation() {
    const [copied, setCopied] = useState(false);

    function copy() {
        navigator.clipboard.writeText(RUM_SNIPPET).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    }

    return (
        <div className="rounded-lg border border-[#D6E4F7] bg-[#F0F6FF] p-4 space-y-2">
            <div className="flex items-start gap-2">
                <Zap className="w-4 h-4 text-[#1D5394] mt-0.5 flex-shrink-0" aria-hidden />
                <div>
                    <p className="text-sm font-semibold text-[#1D1F26]">INP per-element breakdown — no pipeline detected</p>
                    <p className="text-xs text-[#5A6A7E] mt-0.5">
                        CrUX only provides aggregate p75 INP. To get per-interaction element attribution,
                        add <code className="font-mono text-xs bg-[#D6E4F7] px-1 rounded">web-vitals</code> with attribution build to{' '}
                        <code className="font-mono text-xs bg-[#D6E4F7] px-1 rounded">src/instrumentation-client.ts</code>:
                    </p>
                </div>
            </div>
            <div className="relative">
                <pre className="bg-[#1D1F26] text-[#E8EDF2] text-xs rounded p-3 overflow-x-auto leading-relaxed">
                    {RUM_SNIPPET}
                </pre>
                <button
                    type="button"
                    onClick={copy}
                    className="absolute top-2 right-2 text-xs bg-[#2D3748] hover:bg-[#3D4758] text-[#A0AEC0] px-2 py-0.5 rounded transition-colors"
                >
                    {copied ? 'Copied!' : 'Copy'}
                </button>
            </div>
            <p className="text-xs text-[#5A6A7E]">
                Install: <code className="font-mono bg-[#D6E4F7] px-1 rounded">npm i web-vitals</code> — then POST to{' '}
                <code className="font-mono bg-[#D6E4F7] px-1 rounded">/api/analytics/rum</code> to store and surface per-element INP data here.
            </p>
        </div>
    );
}

// ─── External links card ──────────────────────────────────────────────────────

function ExternalLinksCard() {
    return (
        <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-2">
            <h3 className="text-sm font-semibold text-[#1D1F26]">External checks</h3>
            <ul className="space-y-1.5 text-sm">
                {[
                    { href: 'https://pagespeed.web.dev/', label: 'Google PageSpeed Insights', desc: 'Per-URL Lighthouse audit for mobile & desktop.' },
                    { href: 'https://search.google.com/test/mobile-friendly', label: 'Mobile-friendly Test', desc: 'Verify the Googlebot mobile renderer.' },
                    { href: 'https://search.google.com/search-console', label: 'Search Console — Core Web Vitals report', desc: 'Field-data history for 28 days.' },
                ].map(({ href, label, desc }) => (
                    <li key={href}>
                        <a className="inline-flex items-center gap-1 text-[#1D5394] hover:underline" href={href} target="_blank" rel="noreferrer">
                            {label} <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                        </a>
                        <span className="text-[#5A6A7E] ml-2 text-xs">{desc}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────

function Tooltip({ text }: { text: string }) {
    const [visible, setVisible] = useState(false);
    return (
        <span className="relative inline-flex">
            <button
                type="button"
                onMouseEnter={() => setVisible(true)}
                onMouseLeave={() => setVisible(false)}
                onFocus={() => setVisible(true)}
                onBlur={() => setVisible(false)}
                className="text-[#8FA0B4] hover:text-[#5A6A7E]"
                aria-label="More information"
            >
                <Info className="w-3 h-3" aria-hidden />
            </button>
            {visible && (
                <span className="absolute z-10 bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-56 text-xs bg-[#1D1F26] text-white rounded px-2 py-1.5 shadow-lg pointer-events-none leading-relaxed">
                    {text}
                </span>
            )}
        </span>
    );
}
