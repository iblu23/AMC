'use client';

import { memo } from 'react';
import type { RootCause } from '@/lib/observability/correlation';

const TONE: Record<RootCause['severity'], string> = {
    low: 'border-slate-200 bg-slate-50 text-slate-700',
    medium: 'border-amber-200 bg-amber-50 text-amber-700',
    high: 'border-red-200 bg-red-50 text-red-700',
};

export const RootCausePanel = memo(function RootCausePanel({
    causes,
    onSelectCause,
}: {
    causes: RootCause[];
    onSelectCause: (cause: RootCause) => void;
}) {
    return (
        <section className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-[#2D202C]">Root Causes</h3>
            {causes.length === 0 ? (
                <p className="mt-2 text-sm text-[#8FA0B4]">No root causes detected.</p>
            ) : (
                <div className="mt-3 space-y-2">
                    {causes.map((cause) => (
                        <button
                            key={cause.id}
                            type="button"
                            onClick={() => onSelectCause(cause)}
                            className={`w-full rounded-lg border p-2 text-left text-xs ${TONE[cause.severity]}`}
                        >
                            <div className="font-semibold">{cause.title}</div>
                            <div>{cause.description}</div>
                        </button>
                    ))}
                </div>
            )}
        </section>
    );
});
