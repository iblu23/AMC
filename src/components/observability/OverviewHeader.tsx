'use client';

import { memo } from 'react';

interface SessionInfo {
    traceId: string;
    route: string;
    device: string;
}

export const OverviewHeader = memo(function OverviewHeader({
    totalEvents,
    live,
    onToggleLive,
    onGenerateAiSummary,
    aiSummaryLoading,
    session,
}: {
    totalEvents: number;
    live: boolean;
    onToggleLive: () => void;
    onGenerateAiSummary: () => void;
    aiSummaryLoading: boolean;
    session?: SessionInfo | null;
}) {
    return (
        <header className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-lg font-semibold text-[#2E192B]">
                        Unified Observability Overview
                    </h1>
                    <p className="text-xs text-[rgba(46,25,43,0.55)]">
                        Session events: {totalEvents}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={onGenerateAiSummary}
                        disabled={aiSummaryLoading}
                        className="rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/80 px-3 py-1.5 text-sm text-[#2E192B] transition-colors duration-200 ease-in-out hover:bg-[rgba(206,163,120,0.12)] disabled:cursor-not-allowed disabled:opacity-60"
                        aria-label="Generate AI summary report"
                    >
                        {aiSummaryLoading ? 'Generating...' : 'AI Summary'}
                    </button>
                    <button
                        type="button"
                        onClick={onToggleLive}
                        className="rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/80 px-3 py-1.5 text-sm text-[#2E192B] transition-colors duration-200 ease-in-out hover:bg-[rgba(206,163,120,0.12)]"
                        aria-pressed={live}
                        aria-label={
                            live ? 'Pause live data collection' : 'Resume live data collection'
                        }
                    >
                        {live ? 'Pause Live' : 'Resume Live'}
                    </button>
                </div>
            </div>

            {session && (
                <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-[rgba(46,25,43,0.72)] sm:grid-cols-3">
                    <div className="flex gap-1">
                        <dt className="font-medium text-[#2E192B]">Trace</dt>
                        <dd
                            className="truncate font-mono"
                            title={session.traceId}
                            aria-label={`Trace ID: ${session.traceId}`}
                        >
                            {session.traceId.slice(0, 16)}…
                        </dd>
                    </div>
                    <div className="flex gap-1">
                        <dt className="font-medium text-[#2E192B]">Route</dt>
                        <dd className="truncate" title={session.route}>
                            {session.route}
                        </dd>
                    </div>
                    <div className="flex gap-1">
                        <dt className="font-medium text-[#2E192B]">Device</dt>
                        <dd>{session.device}</dd>
                    </div>
                </dl>
            )}
        </header>
    );
});
