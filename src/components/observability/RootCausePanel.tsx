'use client';

import { memo } from 'react';
import type { RootCause } from '@/lib/observability/correlation';

const TONE: Record<RootCause['severity'], string> = {
    low: 'border-[rgba(206,163,120,0.28)] bg-[#F8F5F3] text-[rgba(46,25,43,0.72)]',
    medium: 'border-[#EBCFA8] bg-[#FFF8F0] text-[#7A4A12]',
    high: 'border-[#F2C6C6] bg-[#FFF4F4] text-[#8A1F1F]',
};

export const RootCausePanel = memo(function RootCausePanel({
    causes,
    onSelectCause,
}: {
    causes: RootCause[];
    onSelectCause: (cause: RootCause) => void;
}) {
    return (
        <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <h3 className="text-sm font-semibold text-[#2E192B]">Root Causes</h3>
            {causes.length === 0 ? (
                <p className="mt-2 text-sm text-[rgba(46,25,43,0.55)]">No root causes detected.</p>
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
