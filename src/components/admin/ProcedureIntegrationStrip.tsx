'use client';

import type { ProcedureIntegrationResult } from '@/features/procedures/integration';

const statusStyles: Record<string, string> = {
    ok: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    warning: 'bg-amber-50 text-amber-900 border-amber-200',
    blocked: 'bg-red-50 text-red-900 border-red-200',
    skipped: 'bg-slate-50 text-slate-700 border-slate-200',
};

export default function ProcedureIntegrationStrip({
    integration,
    serverSynced = false,
}: {
    integration: ProcedureIntegrationResult;
    /** True when the latest result came from POST /api/admin/procedures/integration-readiness. */
    serverSynced?: boolean;
}) {
    return (
        <div className="mt-4 rounded-xl border border-[#1D5394]/20 bg-white/90 p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#1A2332]">
                    Phase 12 — system integration
                </h4>
                <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        integration.endToEndReady
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-amber-100 text-amber-900'
                    }`}
                >
                    {integration.endToEndReady ? 'End-to-end ready' : 'Blocked or stale'}
                </span>
            </div>
            <p className="mt-1 text-xs text-[#5A6A7E]">
                Correlation{' '}
                <code className="rounded bg-[#F4F7FA] px-1">{integration.correlationId}</code>
                {serverSynced ? (
                    <span className="ml-2 text-emerald-800">· server verified</span>
                ) : null}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {integration.modules.map((m) => (
                    <div
                        key={m.module}
                        className={`rounded-lg border px-2 py-2 text-xs ${statusStyles[m.status] ?? statusStyles.skipped}`}
                    >
                        <div className="font-semibold capitalize">{m.module}</div>
                        <div className="mt-0.5 opacity-90">{m.status}</div>
                        {m.detail && (
                            <div className="mt-1 text-[11px] leading-snug opacity-95">{m.detail}</div>
                        )}
                    </div>
                ))}
            </div>
            {integration.publishingBlockedReasons.length > 0 && (
                <ul className="mt-2 list-inside list-disc text-xs text-[#7A2F2F]">
                    {integration.publishingBlockedReasons.map((r) => (
                        <li key={r}>{r}</li>
                    ))}
                </ul>
            )}
        </div>
    );
}
