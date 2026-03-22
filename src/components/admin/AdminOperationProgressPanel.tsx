import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Clock3, Loader2 } from 'lucide-react';

export type AdminOperationStatus = 'idle' | 'running' | 'success' | 'error';

type AdminOperationStatTone = 'success' | 'info' | 'neutral' | 'warning' | 'danger';

export interface AdminOperationStat {
    label: string;
    value: number | string;
    tone?: AdminOperationStatTone;
}

export interface AdminOperationIssue {
    id: string;
    label: string;
    message?: string;
}

interface AdminOperationProgressPanelProps {
    title: string;
    description: string;
    status: AdminOperationStatus;
    percentage: number;
    currentItemLabel?: string | null;
    currentItemPrefix?: string;
    stats: AdminOperationStat[];
    issues?: AdminOperationIssue[];
    hiddenIssueCount?: number;
    action?: ReactNode;
    className?: string;
}

const STAT_TONE_CLASSES: Record<AdminOperationStatTone, string> = {
    success: 'border-emerald-100 bg-emerald-50 text-emerald-800',
    info: 'border-blue-100 bg-blue-50 text-blue-800',
    neutral: 'border-slate-200 bg-slate-50 text-slate-800',
    warning: 'border-amber-100 bg-amber-50 text-amber-800',
    danger: 'border-red-100 bg-red-50 text-red-800',
};

const BAR_TONE_CLASSES: Record<Exclude<AdminOperationStatus, 'idle'>, string> = {
    running: 'bg-gradient-to-r from-[#1D5394] via-[#3C78B9] to-[#69A3E4]',
    success: 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-300',
    error: 'bg-gradient-to-r from-red-600 via-red-500 to-red-400',
};

export default function AdminOperationProgressPanel({
    title,
    description,
    status,
    percentage,
    currentItemLabel,
    currentItemPrefix = 'Aktualnie przetwarzany element:',
    stats,
    issues = [],
    hiddenIssueCount = 0,
    action,
    className = '',
}: AdminOperationProgressPanelProps) {
    if (status === 'idle') {
        return null;
    }

    const clampedPercentage = Math.min(100, Math.max(0, Math.round(percentage)));

    return (
        <div
            className={`rounded-2xl border border-[#DDE2E8] bg-white/95 p-5 shadow-[0_10px_30px_rgba(29,83,148,0.08)] ${className}`}
        >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[#1A2332]">
                        {status === 'running' ? (
                            <Loader2 className="h-5 w-5 animate-spin text-[#1D5394]" />
                        ) : status === 'error' ? (
                            <AlertCircle className="h-5 w-5 text-red-600" />
                        ) : (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        )}
                        <h3 className="text-base font-semibold">{title}</h3>
                    </div>
                    <p className="text-sm text-[#5A6A7E]">{description}</p>
                    {currentItemLabel && (
                        <div className="inline-flex items-center gap-2 rounded-full bg-[#EAF1FB] px-3 py-1 text-sm text-[#1D5394]">
                            <Clock3 className="h-4 w-4" />
                            {currentItemPrefix} {currentItemLabel}
                        </div>
                    )}
                </div>

                {action}
            </div>

            <div className="mt-4">
                <div className="mb-2 flex items-center justify-between text-sm text-[#5A6A7E]">
                    <span>Łączny postęp</span>
                    <span className="font-semibold text-[#1A2332]">{clampedPercentage}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-[#E8ECF0]">
                    <div
                        className={`h-full rounded-full transition-all duration-200 ${BAR_TONE_CLASSES[status]}`}
                        style={{ width: `${clampedPercentage}%` }}
                    />
                </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => {
                    const tone = stat.tone ?? 'neutral';
                    return (
                        <div
                            key={stat.label}
                            className={`rounded-xl border px-4 py-3 ${STAT_TONE_CLASSES[tone]}`}
                        >
                            <div className="text-xs font-semibold uppercase tracking-[0.2em] opacity-80">
                                {stat.label}
                            </div>
                            <div className="mt-1 text-2xl font-semibold">{stat.value}</div>
                        </div>
                    );
                })}
            </div>

            {issues.length > 0 && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50/70 p-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-red-800">
                        <AlertCircle className="h-4 w-4" />
                        Elementy z błędem
                    </div>
                    <ul className="space-y-2 text-sm text-red-900">
                        {issues.map((issue) => (
                            <li
                                key={issue.id}
                                className="flex flex-col rounded-lg border border-red-100 bg-white/70 px-3 py-2"
                            >
                                <span className="font-medium">{issue.label}</span>
                                {issue.message && (
                                    <span className="text-xs text-red-700">{issue.message}</span>
                                )}
                            </li>
                        ))}
                    </ul>
                    {hiddenIssueCount > 0 && (
                        <p className="mt-3 text-xs text-red-700">
                            +{hiddenIssueCount} kolejnych elementów z błędem
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
