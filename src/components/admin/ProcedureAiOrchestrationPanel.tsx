'use client';

import type { ProcedureOrchestrationFieldId } from '@/features/procedures/aiOrchestration/types';
import type { ProcedureAiOrchestrationPrefs } from '@/features/procedures/aiOrchestration/types';
import type { PipelineStepResult } from '@/features/procedures/aiOrchestration/types';
import type { SafeAuditEvent } from '@/features/procedures/aiOrchestration/types';
import { phase10Strings } from '@/features/procedures/aiOrchestration/strings';
import type { ProcedureOrchestrationLocale } from '@/features/procedures/aiOrchestration/types';
import { Loader2, RotateCcw, Sparkles } from 'lucide-react';

export interface ProcedureAiOrchestrationPanelProps {
    locale: ProcedureOrchestrationLocale;
    prefs: ProcedureAiOrchestrationPrefs;
    onPrefsChange: (next: ProcedureAiOrchestrationPrefs) => void;
    isRunning: boolean;
    progressLabel?: string;
    lastSteps: PipelineStepResult[];
    staleFields: ProcedureOrchestrationFieldId[];
    canRestore: boolean;
    onGenerateAll: () => void;
    onCancel: () => void;
    onSaveSnapshot: () => void;
    onRestoreSnapshot: () => void;
    onRegenerateDependents: () => void;
    auditEvents: SafeAuditEvent[];
}

export default function ProcedureAiOrchestrationPanel({
    locale,
    prefs,
    onPrefsChange,
    isRunning,
    progressLabel,
    lastSteps,
    staleFields,
    canRestore,
    onGenerateAll,
    onCancel,
    onSaveSnapshot,
    onRestoreSnapshot,
    onRegenerateDependents,
    auditEvents,
}: ProcedureAiOrchestrationPanelProps) {
    const t = phase10Strings(locale);

    return (
        <div className="rounded-xl border border-[#1D5394]/25 bg-gradient-to-br from-[#F8FAFD] to-[#EEF4FB] p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h4 className="flex items-center gap-2 text-sm font-semibold text-[#1A2332]">
                        <Sparkles className="h-4 w-4 text-[#1D5394]" aria-hidden />
                        {t.phase10Title}
                    </h4>
                    <p className="mt-1 max-w-3xl text-xs text-[#5A6A7E]">{t.phase10Intro}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={onGenerateAll}
                        disabled={isRunning}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#1D5394] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#174275] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isRunning ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                {progressLabel ?? t.progressLabel}
                            </>
                        ) : (
                            t.generateAll
                        )}
                    </button>
                    {isRunning && (
                        <button
                            type="button"
                            onClick={onCancel}
                            className="rounded-lg border border-[#C9D4E2] bg-white px-3 py-2 text-sm font-medium text-[#1A2332] hover:bg-[#F4F7FA]"
                        >
                            {t.cancel}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onSaveSnapshot}
                        disabled={isRunning}
                        className="rounded-lg border border-[#C9D4E2] bg-white px-3 py-2 text-xs font-medium text-[#1A2332] hover:bg-[#F4F7FA] disabled:opacity-50"
                    >
                        {t.saveSnapshot}
                    </button>
                    <button
                        type="button"
                        onClick={onRestoreSnapshot}
                        disabled={isRunning || !canRestore}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#CEA277]/50 bg-[#FFF9F2] px-3 py-2 text-xs font-medium text-[#2D202C] hover:bg-[#FEF1E1] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                        {t.restoreSnapshot}
                    </button>
                </div>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#2D202C]">
                    <input
                        type="checkbox"
                        checked={prefs.suggestionsEnabled}
                        onChange={(e) =>
                            onPrefsChange({ ...prefs, suggestionsEnabled: e.target.checked })
                        }
                        className="rounded border-[#D4DCE5]"
                    />
                    {t.prefsSuggestions}
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#2D202C]">
                    <input
                        type="checkbox"
                        checked={prefs.suggestionMode === 'conservative'}
                        onChange={(e) =>
                            onPrefsChange({
                                ...prefs,
                                suggestionMode: e.target.checked ? 'conservative' : 'full',
                            })
                        }
                        className="rounded border-[#D4DCE5]"
                    />
                    {t.prefsConservative}
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#2D202C]">
                    <input
                        type="checkbox"
                        checked={prefs.includeStructuredDataInPipeline}
                        onChange={(e) =>
                            onPrefsChange({
                                ...prefs,
                                includeStructuredDataInPipeline: e.target.checked,
                            })
                        }
                        className="rounded border-[#D4DCE5]"
                    />
                    {t.prefsIncludeSchema}
                </label>
            </div>

            {staleFields.length > 0 && (
                <div
                    className="mt-4 rounded-lg border border-[#E8C9A8] bg-[#FFF8F0] p-3 text-xs text-[#5A3E1C]"
                    role="status"
                >
                    <div className="font-medium">{t.staleHint}</div>
                    <ul className="mt-1 list-disc pl-4">
                        {staleFields.map((f) => (
                            <li key={f}>{f}</li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        onClick={onRegenerateDependents}
                        disabled={isRunning}
                        className="mt-2 rounded-md bg-[#1D5394] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#174275] disabled:opacity-50"
                    >
                        {t.regenerateDependents}
                    </button>
                </div>
            )}

            {lastSteps.length > 0 && (
                <div className="mt-4 rounded-lg border border-[#DDE2E8] bg-white p-3">
                    <div className="text-xs font-semibold uppercase tracking-wide text-[#5A6A7E]">
                        {t.progressLabel}
                    </div>
                    <ol className="mt-2 space-y-1 text-xs text-[#1A2332]">
                        {lastSteps.map((s, i) => (
                            <li key={`${s.id}-${i}`}>
                                <span className={s.ok ? 'text-[#1E5C3B]' : 'text-[#8B2E2E]'}>
                                    {s.ok ? '✓' : '✗'} {s.id}
                                </span>
                                {s.durationMs != null && (
                                    <span className="text-[#5A6A7E]"> · {s.durationMs}ms</span>
                                )}
                                {s.detail && (
                                    <span className="text-[#5A6A7E]"> · {s.detail}</span>
                                )}
                                {s.errorMessage && (
                                    <span className="block text-[#8B2E2E]">{s.errorMessage}</span>
                                )}
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            {auditEvents.length > 0 && (
                <div className="mt-4 max-h-32 overflow-auto rounded-lg border border-[#DDE2E8] bg-white p-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5A6A7E]">
                        {t.auditLog}
                    </div>
                    <ul className="mt-1 space-y-0.5 font-mono text-[10px] text-[#4A5568]">
                        {auditEvents.slice(0, 12).map((ev, i) => (
                            <li key={`${ev.ts}-${i}`}>
                                {ev.ts} · {ev.kind} · {ev.fingerprintPrefix}
                                {ev.step ? ` · ${ev.step}` : ''}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
