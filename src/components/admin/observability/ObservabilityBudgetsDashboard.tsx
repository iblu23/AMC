'use client';

import { memo, useEffect, useMemo, useState } from 'react';
import { BudgetTrendCharts } from './BudgetTrendCharts';
import {
    BUNDLE_BUDGETS,
    WEB_VITAL_BUDGETS,
    buildBaselineFromLatest,
    compareBudgets,
    normalizeBaseline,
    normalizeLatestCiReport,
    type BaselineFile,
    type LatestCiReport,
} from '@/lib/observability/performanceBudgetLogic';

function statusTone(status: 'pass' | 'warn' | 'near' | 'fail'): string {
    if (status === 'fail') return 'text-red-700 bg-red-50 border-red-200';
    if (status === 'warn' || status === 'near')
        return 'text-amber-700 bg-amber-50 border-amber-200';
    return 'text-emerald-700 bg-emerald-50 border-emerald-200';
}

const BudgetRow = memo(function BudgetRow({
    label,
    actual,
    budget,
    status,
}: {
    label: string;
    actual: string;
    budget: string;
    status: 'pass' | 'warn' | 'near' | 'fail';
}) {
    return (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E7E1DD] bg-white p-3">
            <div>
                <p className="text-sm font-semibold text-[#2D202C]">{label}</p>
                <p className="text-xs text-[#8FA0B4]">
                    Actual: {actual} · Budget: {budget}
                </p>
            </div>
            <span
                className={`rounded-md border px-2 py-1 text-xs font-semibold ${statusTone(status)}`}
            >
                {status}
            </span>
        </div>
    );
});

function downloadJson(filename: string, value: unknown): void {
    const json = JSON.stringify(value, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
}

export default function ObservabilityBudgetsDashboard() {
    const [baseline, setBaseline] = useState<BaselineFile | null>(null);
    const [report, setReport] = useState<LatestCiReport | null>(null);

    useEffect(() => {
        let mounted = true;

        const load = async () => {
            const [baselineRes, reportRes] = await Promise.all([
                fetch('/performance/baseline.json', { cache: 'no-store' }).catch(() => null),
                fetch('/performance/latest-ci-report.json', { cache: 'no-store' }).catch(
                    () => null
                ),
            ]);

            const baselineJson = baselineRes && baselineRes.ok ? await baselineRes.json() : null;
            const reportJson = reportRes && reportRes.ok ? await reportRes.json() : null;

            if (!mounted) return;

            setBaseline(normalizeBaseline(baselineJson));
            setReport(normalizeLatestCiReport(reportJson));
        };

        void load();

        return () => {
            mounted = false;
        };
    }, []);

    const comparison = useMemo(() => {
        if (!baseline || !report) return null;
        return compareBudgets(report, baseline);
    }, [baseline, report]);

    if (!baseline || !report || !comparison) {
        return (
            <main className="p-4 md:p-6">
                <section className="rounded-2xl border border-[#E7E1DD] bg-white p-6 text-sm text-[#8FA0B4]">
                    Loading performance budgets...
                </section>
            </main>
        );
    }

    return (
        <main className="space-y-6 p-4 md:p-6" aria-label="Performance budget dashboard">
            <header className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-lg font-semibold text-[#2D202C]">
                        Observability Performance Budgets
                    </h1>
                    <span
                        className={`rounded-md border px-2 py-1 text-xs font-semibold ${
                            comparison.overall === 'pass'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-red-200 bg-red-50 text-red-700'
                        }`}
                    >
                        {comparison.overall}
                    </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            const nextBaseline = buildBaselineFromLatest(report);
                            downloadJson('baseline.json', nextBaseline);
                        }}
                        className="rounded-lg border border-[#D9D2CE] px-3 py-1.5 text-sm text-[#2D202C] transition-colors duration-200 ease-in-out hover:bg-[#F8F5F3]"
                    >
                        Manual Baseline Update
                    </button>
                </div>
            </header>

            <section className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                <div className="space-y-3 rounded-2xl border border-[#E7E1DD] bg-[#FCFBFA] p-4">
                    <h2 className="text-sm font-semibold text-[#2D202C]">Bundle vs Budget</h2>
                    <BudgetRow
                        label="First-load JS"
                        actual={`${report.latest.bundle.firstLoadKB} KB`}
                        budget={`${BUNDLE_BUDGETS.firstLoadMaxKB} KB`}
                        status={comparison.bundle.firstLoad}
                    />
                    <BudgetRow
                        label="Total client JS"
                        actual={`${report.latest.bundle.totalClientKB} KB`}
                        budget={`${BUNDLE_BUDGETS.totalClientJSMaxKB} KB`}
                        status={comparison.bundle.totalClient}
                    />
                    <BudgetRow
                        label="Largest single chunk"
                        actual={`${report.latest.bundle.maxChunkKB} KB`}
                        budget={`${BUNDLE_BUDGETS.maxSingleChunkKB} KB`}
                        status={comparison.bundle.maxChunk}
                    />
                </div>

                <div className="space-y-3 rounded-2xl border border-[#E7E1DD] bg-[#FCFBFA] p-4">
                    <h2 className="text-sm font-semibold text-[#2D202C]">
                        Web Vitals vs Thresholds
                    </h2>
                    <BudgetRow
                        label="LCP"
                        actual={`${report.latest.vitals.lcpMs} ms`}
                        budget={`${WEB_VITAL_BUDGETS.lcpMs} ms`}
                        status={comparison.vitals.lcp}
                    />
                    <BudgetRow
                        label="INP"
                        actual={`${report.latest.vitals.inpMs} ms`}
                        budget={`${WEB_VITAL_BUDGETS.inpMs} ms`}
                        status={comparison.vitals.inp}
                    />
                    <BudgetRow
                        label="CLS"
                        actual={`${report.latest.vitals.cls}`}
                        budget={`${WEB_VITAL_BUDGETS.cls}`}
                        status={comparison.vitals.cls}
                    />
                    <BudgetRow
                        label="TTFB"
                        actual={`${report.latest.vitals.ttfbMs} ms`}
                        budget={`${WEB_VITAL_BUDGETS.ttfbMs} ms`}
                        status={comparison.vitals.ttfb}
                    />
                </div>
            </section>

            <BudgetTrendCharts history={report.history} />

            <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <article className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
                    <h3 className="text-sm font-semibold text-[#2D202C]">Regressions</h3>
                    {comparison.regressions.length ? (
                        <ul className="mt-3 space-y-1 text-sm text-red-700">
                            {comparison.regressions.map((item) => (
                                <li key={item}>• {item}</li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 text-sm text-[#8FA0B4]">No regressions detected.</p>
                    )}
                </article>

                <article className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
                    <h3 className="text-sm font-semibold text-[#2D202C]">Budget Violations</h3>
                    {comparison.violations.length ? (
                        <ul className="mt-3 space-y-1 text-sm text-red-700">
                            {comparison.violations.map((item) => (
                                <li key={item}>• {item}</li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 text-sm text-[#8FA0B4]">No budget violations.</p>
                    )}
                </article>
            </section>
        </main>
    );
}
