'use client';

import { useEffect, useState } from 'react';

interface GateSummary {
    status: 'pass' | 'fail';
    measured?: {
        bundle?: {
            initialGzipKb?: number;
            totalGzipKb?: number;
        };
        webVitals?: {
            lcpP75?: number;
            inpP75?: number;
            clsP75?: number;
        };
    };
    violations?: string[];
    regressions?: string[];
    metadata?: {
        generatedAt?: string;
    };
}

function statusTone(status: 'pass' | 'fail') {
    return status === 'pass'
        ? 'border-[#BFDCCF] bg-[#F3FBF6] text-[#1E5A3C]'
        : 'border-[#F2C6C6] bg-[#FFF4F4] text-[#8A1F1F]';
}

export function CiGateStatusCard() {
    const [summary, setSummary] = useState<GateSummary | null>(null);

    useEffect(() => {
        let mounted = true;

        void fetch('/performance/latest-gate-summary.json', { cache: 'no-store' })
            .then((response) => (response.ok ? response.json() : null))
            .then((payload: GateSummary | null) => {
                if (!mounted) return;
                setSummary(payload);
            })
            .catch(() => {
                if (!mounted) return;
                setSummary(null);
            });

        return () => {
            mounted = false;
        };
    }, []);

    if (!summary) {
        return (
            <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h3 className="text-sm font-semibold text-[#2E192B]">CI/CD Performance Gate</h3>
                <p className="mt-2 text-xs text-[rgba(46,25,43,0.55)]">
                    No gate summary available yet.
                </p>
            </section>
        );
    }

    const violations = summary.violations || [];
    const regressions = summary.regressions || [];

    return (
        <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-[#2E192B]">CI/CD Performance Gate</h3>
                <span
                    className={`rounded-md border px-2 py-1 text-xs font-semibold ${statusTone(summary.status)}`}
                >
                    {summary.status}
                </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-[rgba(46,25,43,0.72)] md:grid-cols-3">
                <div>
                    <p>Initial bundle</p>
                    <p className="font-semibold text-[#2E192B]">
                        {summary.measured?.bundle?.initialGzipKb ?? 'n/a'} KB
                    </p>
                </div>
                <div>
                    <p>Total bundle</p>
                    <p className="font-semibold text-[#2E192B]">
                        {summary.measured?.bundle?.totalGzipKb ?? 'n/a'} KB
                    </p>
                </div>
                <div>
                    <p>LCP p75</p>
                    <p className="font-semibold text-[#2E192B]">
                        {summary.measured?.webVitals?.lcpP75 ?? 'n/a'} ms
                    </p>
                </div>
                <div>
                    <p>INP p75</p>
                    <p className="font-semibold text-[#2E192B]">
                        {summary.measured?.webVitals?.inpP75 ?? 'n/a'} ms
                    </p>
                </div>
                <div>
                    <p>CLS p75</p>
                    <p className="font-semibold text-[#2E192B]">
                        {summary.measured?.webVitals?.clsP75 ?? 'n/a'}
                    </p>
                </div>
                <div>
                    <p>Generated</p>
                    <p className="font-semibold text-[#2E192B]">
                        {summary.metadata?.generatedAt
                            ? new Date(summary.metadata.generatedAt).toLocaleString()
                            : 'n/a'}
                    </p>
                </div>
            </div>

            {violations.length > 0 || regressions.length > 0 ? (
                <div className="mt-3 space-y-1 text-xs text-red-700">
                    {violations.map((item) => (
                        <div key={`v-${item}`}>Violation: {item}</div>
                    ))}
                    {regressions.map((item) => (
                        <div key={`r-${item}`}>Regression: {item}</div>
                    ))}
                </div>
            ) : (
                <p className="mt-3 text-xs text-emerald-700">
                    No violations or regressions detected.
                </p>
            )}
        </section>
    );
}
