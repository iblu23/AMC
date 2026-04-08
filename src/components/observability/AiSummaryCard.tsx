'use client';

export interface ObservabilityAiReport {
    summary: string;
    keyFindings: string[];
    riskAreas: string[];
    recommendations: string[];
    actionPlan: string[];
}

function renderList(title: string, items: string[]) {
    return (
        <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-[0.08em] text-[rgba(46,25,43,0.68)]">
                {title}
            </h4>
            {items.length > 0 ? (
                <ul className="space-y-1.5 text-sm text-[rgba(46,25,43,0.82)]">
                    {items.map((item) => (
                        <li
                            key={`${title}-${item}`}
                            className="rounded-lg border border-[rgba(206,163,120,0.16)] bg-white/70 px-3 py-2"
                        >
                            {item}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-sm text-[rgba(46,25,43,0.55)]">No items available.</p>
            )}
        </div>
    );
}

export function AiSummaryCard({
    loading,
    error,
    report,
    generatedAt,
    periodLabel,
    onGenerate,
    onCopy,
    onExport,
}: {
    loading: boolean;
    error: string | null;
    report: ObservabilityAiReport | null;
    generatedAt: string | null;
    periodLabel: string;
    onGenerate: () => void;
    onCopy: () => void;
    onExport: () => void;
}) {
    return (
        <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-sm font-semibold text-[#2E192B]">AI Summary</h3>
                    <p className="text-xs text-[rgba(46,25,43,0.55)]">
                        Comprehensive observability report for {periodLabel}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={onGenerate}
                        disabled={loading}
                        className="rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/80 px-3 py-1.5 text-sm font-medium text-[#2E192B] transition-colors duration-200 ease-in-out hover:bg-[rgba(206,163,120,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? 'Generating...' : 'Generate Summary'}
                    </button>
                    <button
                        type="button"
                        onClick={onCopy}
                        disabled={!report || loading}
                        className="rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/80 px-3 py-1.5 text-sm text-[#2E192B] transition-colors duration-200 ease-in-out hover:bg-[rgba(206,163,120,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        Copy
                    </button>
                    <button
                        type="button"
                        onClick={onExport}
                        disabled={!report || loading}
                        className="rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/80 px-3 py-1.5 text-sm text-[#2E192B] transition-colors duration-200 ease-in-out hover:bg-[rgba(206,163,120,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        Export
                    </button>
                </div>
            </div>

            {error ? (
                <p className="mt-3 rounded-lg border border-[rgba(168,45,45,0.28)] bg-[rgba(255,240,240,0.82)] px-3 py-2 text-sm text-[#7D2222]">
                    {error}
                </p>
            ) : null}

            {report ? (
                <div className="mt-4 space-y-4">
                    <div className="rounded-xl border border-[rgba(206,163,120,0.16)] bg-white/75 p-3">
                        <h4 className="text-xs font-semibold uppercase tracking-[0.08em] text-[rgba(46,25,43,0.68)]">
                            Executive Summary
                        </h4>
                        <p className="mt-2 text-sm leading-6 text-[rgba(46,25,43,0.82)]">
                            {report.summary || 'No summary generated.'}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                        {renderList('Key Findings', report.keyFindings)}
                        {renderList('Risk Areas', report.riskAreas)}
                        {renderList('Recommendations', report.recommendations)}
                        {renderList('Action Plan', report.actionPlan)}
                    </div>

                    {generatedAt ? (
                        <p className="text-xs text-[rgba(46,25,43,0.55)]">
                            Generated {new Date(generatedAt).toLocaleString()}
                        </p>
                    ) : null}
                </div>
            ) : (
                <p className="mt-3 text-sm text-[rgba(46,25,43,0.55)]">
                    Use AI Summary to generate a comprehensive report from all available
                    observability data for the selected period.
                </p>
            )}
        </section>
    );
}
