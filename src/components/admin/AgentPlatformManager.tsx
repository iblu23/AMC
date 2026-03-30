'use client';

import { useEffect, useState } from 'react';
import { adminApi } from '@/services/adminApi';
import type {
    AgentPlatformSnapshot,
    AgentTaskRequest,
    AgentTaskResult,
} from '@/domains/agent-platform';

function parseJsonValue<T>(label: string, raw: string, fallback: T): T {
    const trimmed = raw.trim();
    if (!trimmed) {
        return fallback;
    }

    try {
        return JSON.parse(trimmed) as T;
    } catch {
        throw new Error(`${label} must be valid JSON.`);
    }
}

function toErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }

    return 'The request failed.';
}

function formatDateTime(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString();
}

export default function AgentPlatformManager() {
    const [snapshot, setSnapshot] = useState<AgentPlatformSnapshot | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [lastResult, setLastResult] = useState<AgentTaskResult | null>(null);
    const [task, setTask] = useState(
        'Create a safe plan for an AI-assisted marketing workflow audit.'
    );
    const [objective, setObjective] = useState(
        'Return a plan first, then surface risks and next execution steps.'
    );
    const [executionMode, setExecutionMode] = useState<'plan_only' | 'execute'>('plan_only');
    const [requireHumanReview, setRequireHumanReview] = useState(true);
    const [strictSourceValidation, setStrictSourceValidation] = useState(false);
    const [metadataText, setMetadataText] = useState('{\n  "channel": "admin-dashboard"\n}');
    const [sourceInputsText, setSourceInputsText] = useState('');
    const [automationActionsText, setAutomationActionsText] = useState('');

    const loadSnapshot = async (showSpinner: boolean) => {
        try {
            if (showSpinner) {
                setLoading(true);
            } else {
                setRefreshing(true);
            }

            const response = await adminApi.getAgentPlatformSnapshot(25);
            setSnapshot(response.data ?? null);
            setError(null);
        } catch (nextError) {
            setError(toErrorMessage(nextError));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        void loadSnapshot(true);
    }, []);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        try {
            setSubmitting(true);
            setError(null);

            const payload: AgentTaskRequest = {
                task,
                objective,
                executionMode,
                requireHumanReview,
                strictSourceValidation,
                metadata: parseJsonValue<Record<string, string>>('Metadata', metadataText, {}),
                sourceInputs: parseJsonValue<AgentTaskRequest['sourceInputs']>(
                    'Source inputs',
                    sourceInputsText,
                    []
                ),
                automationActions: parseJsonValue<AgentTaskRequest['automationActions']>(
                    'Automation actions',
                    automationActionsText,
                    []
                ),
            };

            const response = await adminApi.runAgentPlatformTask(payload);
            setLastResult(response.data ?? null);
            await loadSnapshot(false);
        } catch (nextError) {
            setError(toErrorMessage(nextError));
        } finally {
            setSubmitting(false);
        }
    };

    const nativeLlmCount =
        snapshot?.environment.integrations.filter(
            (integration) =>
                integration.category === 'llm' && integration.connectionMode === 'native'
        ).length ?? 0;
    const connectedNativeLlmCount =
        snapshot?.environment.integrations.filter(
            (integration) =>
                integration.category === 'llm' &&
                integration.connectionMode === 'native' &&
                integration.configured
        ).length ?? 0;

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-[#DDE2E8] bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8FA0B4]">
                            Agent Platform
                        </p>
                        <h1 className="text-2xl font-semibold text-[#1A2332]">
                            Multi-agent orchestration control
                        </h1>
                        <p className="max-w-3xl text-sm leading-6 text-[#5A6A7E]">
                            Submit a task, inspect recent runs, and verify whether the native and
                            gateway connectors required by the platform are available for admin use.
                        </p>
                    </div>
                    <button
                        onClick={() => {
                            void loadSnapshot(false);
                        }}
                        className="inline-flex items-center justify-center rounded-full border border-[#DDE2E8] px-4 py-2 text-sm font-medium text-[#1A2332] transition hover:border-[#1D5394] hover:text-[#1D5394]"
                        disabled={refreshing || loading}
                        type="button"
                    >
                        {refreshing ? 'Refreshing...' : 'Refresh snapshot'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="rounded-2xl border border-[#E7B7B7] bg-[#FFF7F7] px-4 py-3 text-sm text-[#8E2C2C]">
                    {error}
                </div>
            )}

            <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-3xl border border-[#DDE2E8] bg-white p-5 shadow-sm">
                    <p className="text-sm text-[#8FA0B4]">Operational readiness</p>
                    <p className="mt-2 text-2xl font-semibold text-[#1A2332]">
                        {snapshot?.environment.operationalReady ? 'Ready' : 'Attention required'}
                    </p>
                    <p className="mt-2 text-sm text-[#5A6A7E]">
                        {snapshot?.environment.startupChecklist.filter(
                            (item) => item.status === 'complete'
                        ).length ?? 0}
                        {' / '}
                        {snapshot?.environment.startupChecklist.length ?? 0}
                        {' checkpoints complete'}
                    </p>
                </div>
                <div className="rounded-3xl border border-[#DDE2E8] bg-white p-5 shadow-sm">
                    <p className="text-sm text-[#8FA0B4]">Native LLM connectors</p>
                    <p className="mt-2 text-2xl font-semibold text-[#1A2332]">
                        {connectedNativeLlmCount} / {nativeLlmCount}
                    </p>
                    <p className="mt-2 text-sm text-[#5A6A7E]">
                        Direct planner and reviewer narratives use vendor APIs when credentials are
                        present.
                    </p>
                </div>
                <div className="rounded-3xl border border-[#DDE2E8] bg-white p-5 shadow-sm">
                    <p className="text-sm text-[#8FA0B4]">Recent runs</p>
                    <p className="mt-2 text-2xl font-semibold text-[#1A2332]">
                        {snapshot?.history.length ?? 0}
                    </p>
                    <p className="mt-2 text-sm text-[#5A6A7E]">
                        Latest executions retained in runtime memory for fast admin review.
                    </p>
                </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
                <form
                    onSubmit={(event) => {
                        void handleSubmit(event);
                    }}
                    className="space-y-5 rounded-3xl border border-[#DDE2E8] bg-white p-6 shadow-sm"
                >
                    <div className="space-y-1">
                        <h2 className="text-lg font-semibold text-[#1A2332]">Submit task</h2>
                        <p className="text-sm text-[#5A6A7E]">
                            Use plain language for the task. Optional JSON blocks let you attach
                            sources, metadata, and execution actions.
                        </p>
                    </div>

                    <label className="block space-y-2">
                        <span className="text-sm font-medium text-[#1A2332]">Task</span>
                        <textarea
                            value={task}
                            onChange={(event) => setTask(event.target.value)}
                            rows={4}
                            className="w-full rounded-2xl border border-[#DDE2E8] px-4 py-3 text-sm text-[#1A2332] outline-none transition focus:border-[#1D5394]"
                            required
                        />
                    </label>

                    <label className="block space-y-2">
                        <span className="text-sm font-medium text-[#1A2332]">Objective</span>
                        <textarea
                            value={objective}
                            onChange={(event) => setObjective(event.target.value)}
                            rows={3}
                            className="w-full rounded-2xl border border-[#DDE2E8] px-4 py-3 text-sm text-[#1A2332] outline-none transition focus:border-[#1D5394]"
                        />
                    </label>

                    <div className="grid gap-4 md:grid-cols-2">
                        <label className="block space-y-2">
                            <span className="text-sm font-medium text-[#1A2332]">
                                Execution mode
                            </span>
                            <select
                                value={executionMode}
                                onChange={(event) =>
                                    setExecutionMode(event.target.value as 'plan_only' | 'execute')
                                }
                                className="w-full rounded-2xl border border-[#DDE2E8] px-4 py-3 text-sm text-[#1A2332] outline-none transition focus:border-[#1D5394]"
                            >
                                <option value="plan_only">Plan only</option>
                                <option value="execute">Execute</option>
                            </select>
                        </label>

                        <div className="grid gap-3 rounded-2xl border border-[#DDE2E8] p-4">
                            <label className="flex items-center gap-3 text-sm text-[#1A2332]">
                                <input
                                    type="checkbox"
                                    checked={requireHumanReview}
                                    onChange={(event) =>
                                        setRequireHumanReview(event.target.checked)
                                    }
                                    className="h-4 w-4 rounded border-[#C8D1DC]"
                                />
                                Require human review
                            </label>
                            <label className="flex items-center gap-3 text-sm text-[#1A2332]">
                                <input
                                    type="checkbox"
                                    checked={strictSourceValidation}
                                    onChange={(event) =>
                                        setStrictSourceValidation(event.target.checked)
                                    }
                                    className="h-4 w-4 rounded border-[#C8D1DC]"
                                />
                                Strict source validation
                            </label>
                        </div>
                    </div>

                    <div className="grid gap-4 xl:grid-cols-3">
                        <label className="block space-y-2">
                            <span className="text-sm font-medium text-[#1A2332]">
                                Metadata JSON
                            </span>
                            <textarea
                                value={metadataText}
                                onChange={(event) => setMetadataText(event.target.value)}
                                rows={8}
                                className="w-full rounded-2xl border border-[#DDE2E8] px-4 py-3 font-mono text-xs text-[#1A2332] outline-none transition focus:border-[#1D5394]"
                                spellCheck={false}
                            />
                        </label>
                        <label className="block space-y-2">
                            <span className="text-sm font-medium text-[#1A2332]">
                                Source inputs JSON
                            </span>
                            <textarea
                                value={sourceInputsText}
                                onChange={(event) => setSourceInputsText(event.target.value)}
                                rows={8}
                                className="w-full rounded-2xl border border-[#DDE2E8] px-4 py-3 font-mono text-xs text-[#1A2332] outline-none transition focus:border-[#1D5394]"
                                placeholder='[{"title":"Google Search Central","url":"https://developers.google.com/search","type":"official_doc","retrievedAt":"2026-03-30T09:00:00.000Z"}]'
                                spellCheck={false}
                            />
                        </label>
                        <label className="block space-y-2">
                            <span className="text-sm font-medium text-[#1A2332]">
                                Automation actions JSON
                            </span>
                            <textarea
                                value={automationActionsText}
                                onChange={(event) => setAutomationActionsText(event.target.value)}
                                rows={8}
                                className="w-full rounded-2xl border border-[#DDE2E8] px-4 py-3 font-mono text-xs text-[#1A2332] outline-none transition focus:border-[#1D5394]"
                                placeholder='[{"provider":"n8n","type":"webhook","operation":"run-audit"}]'
                                spellCheck={false}
                            />
                        </label>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-[#EEF2F6] pt-4">
                        <p className="text-sm text-[#5A6A7E]">
                            Admin auth is required. External execution only runs in execute mode.
                        </p>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="inline-flex items-center justify-center rounded-full bg-[#1D5394] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#174476] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {submitting ? 'Submitting...' : 'Run task'}
                        </button>
                    </div>
                </form>

                <div className="space-y-6">
                    <section className="rounded-3xl border border-[#DDE2E8] bg-white p-6 shadow-sm">
                        <div className="space-y-1">
                            <h2 className="text-lg font-semibold text-[#1A2332]">Latest result</h2>
                            <p className="text-sm text-[#5A6A7E]">
                                The latest task response returned by the orchestration endpoint.
                            </p>
                        </div>

                        {!lastResult && (
                            <p className="mt-4 text-sm text-[#8FA0B4]">
                                No task has been submitted from this session yet.
                            </p>
                        )}

                        {lastResult && (
                            <div className="mt-4 space-y-4 text-sm text-[#1A2332]">
                                <div className="rounded-2xl bg-[#F7F9FB] p-4">
                                    <p className="font-medium">{lastResult.summary}</p>
                                    <p className="mt-2 text-[#5A6A7E]">
                                        Decision: {lastResult.review.decision} · Duration average:{' '}
                                        {lastResult.monitor.averageDurationMs} ms
                                    </p>
                                </div>
                                {lastResult.plan.plannerNarrative && (
                                    <div>
                                        <p className="font-medium text-[#1A2332]">
                                            Planner narrative
                                        </p>
                                        <p className="mt-1 text-[#5A6A7E]">
                                            {lastResult.plan.plannerNarrative}
                                        </p>
                                    </div>
                                )}
                                {lastResult.review.reviewNarrative && (
                                    <div>
                                        <p className="font-medium text-[#1A2332]">
                                            Reviewer narrative
                                        </p>
                                        <p className="mt-1 text-[#5A6A7E]">
                                            {lastResult.review.reviewNarrative}
                                        </p>
                                    </div>
                                )}
                                <div>
                                    <p className="font-medium text-[#1A2332]">Messages</p>
                                    <div className="mt-2 space-y-2">
                                        {lastResult.messages.slice(-5).map((message) => (
                                            <div
                                                key={message.id}
                                                className="rounded-2xl border border-[#E7ECF2] px-3 py-2"
                                            >
                                                <p className="text-xs uppercase tracking-[0.18em] text-[#8FA0B4]">
                                                    {message.from} to {message.to}
                                                </p>
                                                <p className="mt-1 text-sm text-[#1A2332]">
                                                    {message.summary}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="rounded-3xl border border-[#DDE2E8] bg-white p-6 shadow-sm">
                        <div className="space-y-1">
                            <h2 className="text-lg font-semibold text-[#1A2332]">
                                Recent run history
                            </h2>
                            <p className="text-sm text-[#5A6A7E]">
                                Runtime-retained history from the service snapshot endpoint.
                            </p>
                        </div>

                        {loading && (
                            <p className="mt-4 text-sm text-[#8FA0B4]">Loading snapshot...</p>
                        )}

                        {!loading && (!snapshot || snapshot.history.length === 0) && (
                            <p className="mt-4 text-sm text-[#8FA0B4]">
                                No run history is available yet.
                            </p>
                        )}

                        {!loading && snapshot && snapshot.history.length > 0 && (
                            <div className="mt-4 space-y-3">
                                {snapshot.history.map((entry) => (
                                    <div
                                        key={entry.id}
                                        className="rounded-2xl border border-[#E7ECF2] p-4"
                                    >
                                        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                                            <div className="space-y-1">
                                                <p className="font-medium text-[#1A2332]">
                                                    {entry.task}
                                                </p>
                                                <p className="text-sm text-[#5A6A7E]">
                                                    {entry.summary}
                                                </p>
                                            </div>
                                            <div className="text-right text-xs uppercase tracking-[0.18em] text-[#8FA0B4]">
                                                <p>{entry.decision}</p>
                                                <p>{entry.executionMode}</p>
                                            </div>
                                        </div>
                                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#5A6A7E]">
                                            <span>Domain: {entry.inferredDomain}</span>
                                            <span>Duration: {entry.durationMs} ms</span>
                                            <span>
                                                Human review:{' '}
                                                {entry.humanReviewRequired ? 'Yes' : 'No'}
                                            </span>
                                            <span>
                                                Completed: {formatDateTime(entry.completedAt)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}
