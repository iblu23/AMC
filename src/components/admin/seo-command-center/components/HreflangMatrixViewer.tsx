'use client';

import { useCallback, useEffect, useState } from 'react';
import {
    AlertCircle,
    CheckCircle2,
    RefreshCcw,
    Loader2,
    ChevronDown,
    ChevronUp,
    Eye,
} from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import type { HreflangAuditResponse, HreflangAuditIssue } from '@/services/adminApi/modules/seo';

interface HreflangMatrixViewerProps {
    onError?: (message: string) => void;
}

export default function HreflangMatrixViewer({ onError }: HreflangMatrixViewerProps) {
    const [report, setReport] = useState<HreflangAuditResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [expandedLocales, setExpandedLocales] = useState<Set<string>>(new Set());

    const loadReport = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminApi.getHreflangAudit();
            if (res.success && res.data) {
                setReport(res.data);
            } else {
                onError?.('Failed to load hreflang audit report');
            }
        } catch (err) {
            onError?.(err instanceof Error ? err.message : 'Failed to load hreflang audit');
        } finally {
            setLoading(false);
        }
    }, [onError]);

    useEffect(() => {
        void loadReport();
    }, [loadReport]);

    const toggleLocale = (locale: string) => {
        setExpandedLocales((prev) => {
            const next = new Set(prev);
            if (next.has(locale)) {
                next.delete(locale);
            } else {
                next.add(locale);
            }
            return next;
        });
    };

    const groupedIssues: Map<string, HreflangAuditIssue[]> = new Map();
    report?.issues.forEach((issue) => {
        const key = issue.locale || 'no-locale';
        if (!groupedIssues.has(key)) {
            groupedIssues.set(key, []);
        }
        groupedIssues.get(key)?.push(issue);
    });

    const SUPPORTED_LOCALES = ['pl', 'en', 'de'];

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {report && report.summary.issueCount === 0 ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                        <AlertCircle className="w-5 h-5 text-amber-600" />
                    )}
                    <div>
                        <h3 className="font-semibold text-sm text-[#1D1F26]">
                            Hreflang Matrix Validator
                        </h3>
                        <p className="text-xs text-[#5A6A7E]">
                            Detects missing return tags, orphaned locales, and cross-locale issues.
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
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <div className="rounded-md bg-blue-50 border border-blue-200 p-3">
                            <div className="text-2xl font-bold text-blue-900">
                                {report.summary.auditedSources}
                            </div>
                            <div className="text-xs text-blue-800">Pages Audited</div>
                        </div>
                        <div className="rounded-md bg-amber-50 border border-amber-200 p-3">
                            <div className="text-2xl font-bold text-amber-900">
                                {report.summary.issueCount}
                            </div>
                            <div className="text-xs text-amber-800">Total Issues</div>
                        </div>
                        <div className="rounded-md bg-red-50 border border-red-200 p-3">
                            <div className="text-2xl font-bold text-red-900">
                                {report.summary.errorCount}
                            </div>
                            <div className="text-xs text-red-800">Errors</div>
                        </div>
                        <div className="rounded-md bg-green-50 border border-green-200 p-3">
                            <div className="text-2xl font-bold text-green-900">
                                {report.summary.auditedSources - report.summary.sourcesWithIssues}
                            </div>
                            <div className="text-xs text-green-800">OK Pages</div>
                        </div>
                    </div>

                    {/* Locale Matrix */}
                    <div className="rounded-lg border border-[#E2E6EA] bg-white overflow-hidden">
                        <div className="bg-[#F9FAFB] border-b border-[#E2E6EA] p-3">
                            <h4 className="font-semibold text-xs text-[#5A6A7E]">
                                Supported Locales
                            </h4>
                        </div>
                        <div className="divide-y divide-[#E2E6EA]">
                            {SUPPORTED_LOCALES.map((locale) => {
                                const localeIssues = groupedIssues.get(locale) || [];
                                const isExpanded = expandedLocales.has(locale);
                                const hasIssues = localeIssues.length > 0;

                                return (
                                    <div key={locale}>
                                        <button
                                            type="button"
                                            onClick={() => toggleLocale(locale)}
                                            className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#F9FAFB] transition-colors text-left"
                                        >
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div
                                                    className={`flex-shrink-0 font-mono text-sm font-semibold rounded px-2 py-1 ${
                                                        hasIssues
                                                            ? 'bg-amber-100 text-amber-900'
                                                            : 'bg-green-100 text-green-900'
                                                    }`}
                                                >
                                                    {locale.toUpperCase()}
                                                </div>
                                                <div className="flex-1">
                                                    {hasIssues ? (
                                                        <div className="text-sm text-amber-900">
                                                            <strong>
                                                                {localeIssues.length} issue
                                                                {localeIssues.length !== 1
                                                                    ? 's'
                                                                    : ''}
                                                            </strong>
                                                        </div>
                                                    ) : (
                                                        <div className="text-sm text-green-900">
                                                            ✓ All hreflang tags valid
                                                        </div>
                                                    )}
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

                                        {/* Issues Detail */}
                                        {isExpanded && hasIssues && (
                                            <div className="bg-[#F9FAFB] px-4 py-3 border-t border-[#E2E6EA] space-y-2">
                                                {localeIssues.map((issue, idx) => (
                                                    <div
                                                        key={idx}
                                                        className={`text-xs rounded-md p-2 ${
                                                            issue.severity === 'error'
                                                                ? 'bg-red-50 border border-red-200 text-red-900'
                                                                : 'bg-amber-50 border border-amber-200 text-amber-900'
                                                        }`}
                                                    >
                                                        <div className="font-semibold">
                                                            {issue.code}
                                                        </div>
                                                        <div className="mt-1">{issue.message}</div>
                                                        {issue.url && (
                                                            <div className="mt-1 font-mono text-xs truncate opacity-75">
                                                                {issue.url}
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

                    {/* Affected Pages */}
                    {report.sources.length > 0 && (
                        <div className="rounded-lg border border-[#E2E6EA] bg-white overflow-hidden">
                            <div className="bg-[#F9FAFB] border-b border-[#E2E6EA] p-3">
                                <h4 className="font-semibold text-xs text-[#5A6A7E]">
                                    Audited Pages ({report.sources.length})
                                </h4>
                            </div>
                            <div className="divide-y divide-[#E2E6EA] max-h-96 overflow-y-auto">
                                {report.sources.slice(0, 10).map((source, idx) => (
                                    <div key={idx} className="p-3 text-xs space-y-1">
                                        <div className="font-mono text-[#1D5394]">
                                            {source.sourceKey}
                                        </div>
                                        {source.canonicalUrl && (
                                            <div className="text-[#5A6A7E]">
                                                Canonical:{' '}
                                                <span className="font-mono">
                                                    {source.canonicalUrl}
                                                </span>
                                            </div>
                                        )}
                                        {Object.keys(source.hreflang).length > 0 && (
                                            <div className="text-[#5A6A7E]">
                                                Hreflang: {Object.keys(source.hreflang).join(', ')}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                            {report.sources.length > 10 && (
                                <div className="bg-[#F9FAFB] border-t border-[#E2E6EA] p-2 text-xs text-center text-[#5A6A7E]">
                                    +{report.sources.length - 10} more pages
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
