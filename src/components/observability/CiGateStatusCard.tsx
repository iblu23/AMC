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
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : 'border-red-200 bg-red-50 text-red-700';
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
            <section className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
                <h3 className="text-sm font-semibold text-[#2D202C]">CI/CD Performance Gate</h3>
                <p className="mt-2 text-xs text-[#8FA0B4]">No gate summary available yet.</p>
            </section>
        );
    }

    const violations = summary.violations || [];
    const regressions = summary.regressions || [];

    return (
        <section className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-[#2D202C]">CI/CD Performance Gate</h3>
                <span
                    className={`rounded-md border px-2 py-1 text-xs font-semibold ${statusTone(summary.status)}`}
                >
                    {summary.status}
                </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-[#5A6A7E] md:grid-cols-3">
                <div>
                    <p>Initial bundle</p>
                    <p className="font-semibold text-[#2D202C]">
                        {summary.measured?.bundle?.initialGzipKb ?? 'n/a'} KB
                    </p>
                </div>
                <div>
                    <p>Total bundle</p>
                    <p className="font-semibold text-[#2D202C]">
                        {summary.measured?.bundle?.totalGzipKb ?? 'n/a'} KB
                    </p>
                </div>
                <div>
                    <p>LCP p75</p>
                    <p className="font-semibold text-[#2D202C]">
                        {summary.measured?.webVitals?.lcpP75 ?? 'n/a'} ms
                    </p>
                </div>
                <div>
                    <p>INP p75</p>
                    <p className="font-semibold text-[#2D202C]">
                        {summary.measured?.webVitals?.inpP75 ?? 'n/a'} ms
                    </p>
                </div>
                <div>
                    <p>CLS p75</p>
                    <p className="font-semibold text-[#2D202C]">
                        {summary.measured?.webVitals?.clsP75 ?? 'n/a'}
                    </p>
                </div>
                <div>
                    <p>Generated</p>
                    <p className="font-semibold text-[#2D202C]">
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
