import type { ReactNode } from 'react';

export default function ObservabilityLayout({ children }: { children: ReactNode }) {
    return (
        <section className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(255,248,235,0.38),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(234,228,236,0.45),transparent_28%),linear-gradient(180deg,#FFFDFA_0%,#FAF5EE_100%)] px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1600px] space-y-4">
                <header className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-6 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[rgba(46,25,43,0.55)]">
                        Admin analytics
                    </p>
                    <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#2E192B]">
                        Observability Console
                    </h1>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-[rgba(46,25,43,0.72)]">
                        Unified premium surfaces for overview, vitals, react, traces, GPU, assets,
                        and budgets with consistent controls and status language.
                    </p>
                </header>
                {children}
            </div>
        </section>
    );
}
