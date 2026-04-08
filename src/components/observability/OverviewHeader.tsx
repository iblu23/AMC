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
    session,
}: {
    totalEvents: number;
    live: boolean;
    onToggleLive: () => void;
    session?: SessionInfo | null;
}) {
    return (
        <header className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-lg font-semibold text-[#2D202C]">
                        Unified Observability Overview
                    </h1>
                    <p className="text-xs text-[#8FA0B4]">Session events: {totalEvents}</p>
                </div>
                <button
                    type="button"
                    onClick={onToggleLive}
                    className="rounded-lg border border-[#D9D2CE] px-3 py-1.5 text-sm text-[#2D202C] transition-colors duration-200 ease-in-out hover:bg-[#F8F5F3]"
                    aria-pressed={live}
                    aria-label={live ? 'Pause live data collection' : 'Resume live data collection'}
                >
                    {live ? 'Pause Live' : 'Resume Live'}
                </button>
            </div>

            {session && (
                <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-[#5A6A7E] sm:grid-cols-3">
                    <div className="flex gap-1">
                        <dt className="font-medium text-[#2D202C]">Trace</dt>
                        <dd
                            className="truncate font-mono"
                            title={session.traceId}
                            aria-label={`Trace ID: ${session.traceId}`}
                        >
                            {session.traceId.slice(0, 16)}…
                        </dd>
                    </div>
                    <div className="flex gap-1">
                        <dt className="font-medium text-[#2D202C]">Route</dt>
                        <dd className="truncate" title={session.route}>
                            {session.route}
                        </dd>
                    </div>
                    <div className="flex gap-1">
                        <dt className="font-medium text-[#2D202C]">Device</dt>
                        <dd>{session.device}</dd>
                    </div>
                </dl>
            )}
        </header>
    );
});
