'use client';

import { memo, useMemo } from 'react';
import type { CiRunPoint } from '@/lib/observability/performanceBudgetLogic';

function linePath(values: number[], width: number, height: number, pad: number): string {
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const span = Math.max(1e-9, max - min);
    const chartW = width - pad * 2;
    const chartH = height - pad * 2;

    return values
        .map((value, index) => {
            const x = pad + (index / Math.max(values.length - 1, 1)) * chartW;
            const y = pad + chartH - ((value - min) / span) * chartH;
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
        })
        .join(' ');
}

const TrendCard = memo(function TrendCard({
    title,
    values,
    stroke,
}: {
    title: string;
    values: number[];
    stroke: string;
}) {
    if (values.length === 0) {
        return (
            <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h3 className="text-sm font-semibold text-[#2E192B]">{title}</h3>
                <p className="mt-2 text-sm text-[rgba(46,25,43,0.55)]">No trend data.</p>
            </article>
        );
    }

    const width = 340;
    const height = 160;
    const pad = 16;
    const path = linePath(values, width, height, pad);

    return (
        <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <h3 className="text-sm font-semibold text-[#2E192B]">{title}</h3>
            <svg viewBox={`0 0 ${width} ${height}`} className="mt-3 h-40 w-full">
                <path d={path} fill="none" stroke={stroke} strokeWidth="2.5" />
            </svg>
        </article>
    );
});

export const BudgetTrendCharts = memo(function BudgetTrendCharts({
    history,
}: {
    history: CiRunPoint[];
}) {
    const trimmed = useMemo(() => history.slice(-24), [history]);

    const lcpValues = trimmed.map((run) => run.vitals.lcpMs);
    const inpValues = trimmed.map((run) => run.vitals.inpMs);
    const clsValues = trimmed.map((run) => run.vitals.cls);
    const bundleValues = trimmed.map((run) => run.bundle.totalClientKB);

    return (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <TrendCard title="LCP Trend" values={lcpValues} stroke="#1D5394" />
            <TrendCard title="INP Trend" values={inpValues} stroke="#CEA277" />
            <TrendCard title="CLS Trend" values={clsValues} stroke="#7C3AED" />
            <TrendCard title="Total Client JS Trend" values={bundleValues} stroke="#EA580C" />
        </section>
    );
});
