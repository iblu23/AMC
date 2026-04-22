'use client';

import { useCallback, useEffect, useState } from 'react';
import {
    AlertCircle,
    CheckCircle2,
    RefreshCcw,
    Loader2,
    ChevronDown,
    ChevronUp,
    AlertTriangle,
} from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import type { HttpStatusAuditResult } from '@/lib/httpStatusAudit';

interface HttpStatusAuditPanelProps {
    onError?: (message: string) => void;
}

const STATUS_CLASS_META: Record<
    string,
    { label: string; color: string; bgColor: string; borderColor: string; icon: typeof CheckCircle2 }
> = {
    '2xx': {
        label: 'OK',
        color: 'text-green-900',
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200',
        icon: CheckCircle2,
    },
    '3xx': {
        label: 'Redirects',
        color: 'text-amber-900',
        bgColor: 'bg-amber-50',
        borderColor: 'border-amber-200',
        icon: AlertTriangle,
    },
    '4xx': {
        label: 'Client Errors',
        color: 'text-red-900',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        icon: AlertCircle,
    },
    '5xx': {
        label: 'Server Errors',
        color: 'text-red-900',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        icon: AlertCircle,
    },
};

export default function HttpStatusAuditPanel({ onError }: HttpStatusAuditPanelProps) {
    const [report, setReport] = useState<HttpStatusAuditResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

    const loadReport = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminApi.getHttpStatusAudit();
            if (res.success && res.data) {
                setReport(res.data);
            } else {
                onError?.('Failed to load HTTP status audit');
            }
        } catch (err) {
            onError?.(err instanceof Error ? err.message : 'Failed to load HTTP status audit');
        } finally {
            setLoading(false);
        }
    }, [onError]);

    useEffect(() => {
        void loadReport();
    }, [loadReport]);

    const toggleGroup = (group: string) => {
        setExpandedGroups((prev) => {
            const next = new Set(prev);
            if (next.has(group)) next.delete(group);
            else next.add(group);
            return next;
        });
    };

    const totalIssues = report
        ? report.summary.distribution['4xx'] + report.summary.distribution['5xx']
        : 0;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {report && totalIssues === 0 ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                        <AlertCircle className="w-5 h-5 text-amber-600" />
                    )}
                    <div>
                        <h3 className="font-semibold text-sm text-[#1D1F26]">
                            HTTP Status Audit
                        </h3>
                        <p className="text-xs text-[#5A6A7E]">
                            3xx chains, 4xx client errors, 5xx server errors with drill-down.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => void loadReport()}
                    disabled={loading}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E2E6EA] bg-white px-2 py-1 text-xs hover:bg-[#F4F6F8] disabled:opacity-50"
                >
                    {loading ? (
                        <Loader2 className="w-3 h-3 animate-spin" aria-hidden />
                    ) : (
                        <RefreshCcw className="w-3 h-3" aria-hidden />
                    )}
                    Reload
                </button>
            </div>

            {!report ? (
                <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-[#1D5394]" />
                </div>
            ) : (
                <>
                    {/* Summary Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                        <div className="rounded-md bg-blue-50 border border-blue-200 p-3">
                            <div className="text-2xl font-bold text-blue-900">
                                {report.summary.pagesCrawled}
                            </div>
                            <div className="text-xs text-blue-800">Pages Checked</div>
                        </div>
                        {(['2xx', '3xx', '4xx', '5xx'] as const).map((cls) => {
                            const meta = STATUS_CLASS_META[cls];
                            const count = report.summary.distribution[cls];
                            return (
                                <div
                                    key={cls}
                                    className={`rounded-md ${meta.bgColor} border ${meta.borderColor} p-3`}
                                >
                                    <div className={`text-2xl font-bold ${meta.color}`}>
                                        {count}
                                    </div>
                                    <div className={`text-xs ${meta.color.replace('900', '800')}`}>
                                        {cls} {meta.label}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Grouped Status Entries */}
                    <div className="rounded-lg border border-[#E2E6EA] bg-white overflow-hidden">
                        <div className="bg-[#F9FAFB] border-b border-[#E2E6EA] p-3">
                            <h4 className="font-semibold text-xs text-[#5A6A7E]">
                                Status Code Breakdown
                            </h4>
                        </div>
                        <div className="divide-y divide-[#E2E6EA]">
                            {(['3xx', '4xx', '5xx'] as const).map((cls) => {
                                const entries = report.byCategory[cls] ?? [];
                                const meta = STATUS_CLASS_META[cls];
                                const isExpanded = expandedGroups.has(cls);

                                if (entries.length === 0) return null;

                                return (
                                    <div key={cls}>
                                        <button
                                            type="button"
                                            onClick={() => toggleGroup(cls)}
                                            className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#F9FAFB] transition-colors text-left"
                                        >
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div
                                                    className={`flex-shrink-0 font-mono text-sm font-semibold rounded px-2 py-1 ${meta.bgColor} ${meta.color}`}
                                                >
                                                    {cls}
                                                </div>
                                                <div className="flex-1">
                                                    <div className={`text-sm ${meta.color}`}>
                                                        <strong>
                                                            {entries.length} URL
                                                            {entries.length !== 1 ? 's' : ''}
                                                        </strong>{' '}
                                                        — {meta.label}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex-shrink-0 text-[#5A6A7E]">
                                                {isExpanded ? (
                                                    <ChevronUp className="w-4 h-4" />
                                                ) : (
                                                    <ChevronDown className="w-4 h-4" />
                                                )}
                                            </div>
                                        </button>

                                        {isExpanded && (
                                            <div className="bg-[#F9FAFB] px-4 py-3 border-t border-[#E2E6EA] space-y-1.5 max-h-72 overflow-y-auto">
                                                {entries.map((entry, idx) => (
                                                    <div
                                                        key={idx}
                                                        className={`text-xs rounded-md p-2 ${meta.bgColor} border ${meta.borderColor} ${meta.color}`}
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-semibold font-mono">
                                                                {entry.statusCode}
                                                            </span>
                                                            <span className="font-mono truncate flex-1">
                                                                {entry.url}
                                                            </span>
                                                        </div>
                                                        {entry.redirectTarget && (
                                                            <div className="mt-1 text-xs opacity-75">
                                                                → {entry.redirectTarget}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Redirect Chains */}
                    {report.redirectChains.length > 0 && (
                        <div className="rounded-md bg-amber-50 border border-amber-200 p-3">
                            <div className="font-semibold text-xs text-amber-900 mb-2">
                                ⛓ Redirect Chains ({report.redirectChains.length})
                            </div>
                            <div className="space-y-2">
                                {report.redirectChains.slice(0, 5).map((chain, idx) => (
                                    <div key={idx} className="text-xs text-amber-900">
                                        <span className="font-mono">{chain.startUrl}</span>
                                        <span className="mx-1">→</span>
                                        <span className="font-mono">{chain.finalStatus}</span>
                                        <span className="text-amber-700 ml-2">
                                            ({chain.chain.length} hop{chain.chain.length !== 1 ? 's' : ''})
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
