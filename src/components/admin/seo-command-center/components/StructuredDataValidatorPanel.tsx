'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCcw, Loader2, ChevronDown, ChevronUp, Code2 } from 'lucide-react';
import { adminApi } from '@/services/adminApi';
import type { StructuredDataAuditResult, SchemaPageSummary } from '@/lib/structuredDataValidator';

interface Props { onError?: (msg: string) => void; }

export default function StructuredDataValidatorPanel({ onError }: Props) {
    const [report, setReport] = useState<StructuredDataAuditResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [filter, setFilter] = useState<'all' | 'errors' | 'valid'>('all');

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminApi.getStructuredDataAudit();
            if (res.success && res.data) setReport(res.data);
            else onError?.('Failed to load structured-data audit');
        } catch (err) {
            onError?.(err instanceof Error ? err.message : 'Failed to load structured-data audit');
        } finally { setLoading(false); }
    }, [onError]);

    useEffect(() => { void load(); }, [load]);

    const toggle = (k: string) => setExpanded(p => { const n = new Set(p); n.has(k) ? n.delete(k) : n.add(k); return n; });

    const pages: SchemaPageSummary[] = report
        ? report.pages.filter(p => filter === 'errors' ? !p.valid : filter === 'valid' ? p.valid : true)
        : [];

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {report && report.pagesWithErrors === 0 ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : <Code2 className="w-5 h-5 text-amber-600" />}
                    <div>
                        <h3 className="font-semibold text-sm text-[#1D1F26]">Structured-Data Validator</h3>
                        <p className="text-xs text-[#5A6A7E]">Schema.org JSON-LD validation per page.</p>
                    </div>
                </div>
                <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-1 rounded-md border border-[#E2E6EA] bg-white px-2 py-1 text-xs hover:bg-[#F4F6F8] disabled:opacity-50">
                    {loading ? <Loader2 className="w-3 h-3 animate-spin" aria-hidden /> : <RefreshCcw className="w-3 h-3" aria-hidden />} Reload
                </button>
            </div>

            {!report ? (
                <div className="flex items-center justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-[#1D5394]" /></div>
            ) : (
                <>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <div className="rounded-md bg-blue-50 border border-blue-200 p-3"><div className="text-2xl font-bold text-blue-900">{report.totalPages}</div><div className="text-xs text-blue-800">Total Pages</div></div>
                        <div className="rounded-md bg-green-50 border border-green-200 p-3"><div className="text-2xl font-bold text-green-900">{report.pagesWithSchema}</div><div className="text-xs text-green-800">With Schema</div></div>
                        <div className="rounded-md bg-red-50 border border-red-200 p-3"><div className="text-2xl font-bold text-red-900">{report.pagesWithErrors}</div><div className="text-xs text-red-800">With Errors</div></div>
                        <div className="rounded-md bg-amber-50 border border-amber-200 p-3"><div className="text-2xl font-bold text-amber-900">{report.issues.length}</div><div className="text-xs text-amber-800">Total Issues</div></div>
                    </div>

                    <div className="flex gap-1 rounded-full border border-[#E2E6EA] bg-white p-1 w-fit">
                        {(['all', 'errors', 'valid'] as const).map(f => (
                            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${filter === f ? 'bg-[#1D5394] text-white' : 'text-[#5A6A7E] hover:bg-[#F4F6F8]'}`}>
                                {f} ({f === 'all' ? report.pages.length : f === 'errors' ? report.pagesWithErrors : report.pages.length - report.pagesWithErrors})
                            </button>
                        ))}
                    </div>

                    <div className="rounded-lg border border-[#E2E6EA] bg-white overflow-hidden">
                        <div className="divide-y divide-[#E2E6EA] max-h-[32rem] overflow-y-auto">
                            {pages.length === 0 ? (
                                <div className="p-4 text-xs text-[#5A6A7E] text-center">No pages match filter.</div>
                            ) : pages.map(page => {
                                const isOpen = expanded.has(page.pageKey);
                                const issues = report.issues.filter(i => i.pageKey === page.pageKey);
                                return (
                                    <div key={page.pageKey}>
                                        <button type="button" onClick={() => toggle(page.pageKey)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#F9FAFB] text-left">
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                {page.valid ? <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />}
                                                <div className="flex-1 min-w-0">
                                                    <div className="text-sm font-mono text-[#1D1F26] truncate">{page.pageKey}</div>
                                                    <div className="text-xs text-[#5A6A7E] mt-0.5">
                                                        Types: {page.schemaTypes.length > 0 ? page.schemaTypes.join(', ') : 'none'}
                                                        {page.errorCount > 0 && <span className="text-red-600 ml-2">{page.errorCount} error{page.errorCount !== 1 ? 's' : ''}</span>}
                                                        {page.warningCount > 0 && <span className="text-amber-600 ml-2">{page.warningCount} warning{page.warningCount !== 1 ? 's' : ''}</span>}
                                                    </div>
                                                </div>
                                            </div>
                                            {isOpen ? <ChevronUp className="w-4 h-4 text-[#5A6A7E]" /> : <ChevronDown className="w-4 h-4 text-[#5A6A7E]" />}
                                        </button>
                                        {isOpen && issues.length > 0 && (
                                            <div className="bg-[#F9FAFB] px-4 py-3 border-t border-[#E2E6EA] space-y-1.5">
                                                {issues.map((issue, idx) => (
                                                    <div key={idx} className={`text-xs rounded-md p-2 ${issue.severity === 'error' ? 'bg-red-50 border border-red-200 text-red-900' : issue.severity === 'warning' ? 'bg-amber-50 border border-amber-200 text-amber-900' : 'bg-blue-50 border border-blue-200 text-blue-900'}`}>
                                                        <div className="flex items-start gap-2"><span className="font-semibold uppercase text-[10px]">{issue.severity}</span><span className="flex-1">{issue.message}</span></div>
                                                        <div className="mt-1 font-mono text-xs opacity-75">{issue.schemaType}.{issue.field}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
