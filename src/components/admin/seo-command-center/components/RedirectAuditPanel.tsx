'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCcw, Loader2, ChevronRight, Copy, Check } from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import type { RedirectAuditResult } from '@/lib/redirectAudit';

interface RedirectAuditPanelProps {
    onError?: (message: string) => void;
}

export default function RedirectAuditPanel({ onError }: RedirectAuditPanelProps) {
    const [report, setReport] = useState<RedirectAuditResult | null>(null);
    const [copiedPath, setCopiedPath] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const loadReport = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminApi.getRedirectAudit();
            if (res.success && res.data) {
                setReport(res.data);
            } else {
                onError?.('Failed to load redirect audit report');
            }
        } catch (err) {
            onError?.(err instanceof Error ? err.message : 'Failed to load redirect audit');
        } finally {
            setLoading(false);
        }
    }, []);

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedPath(text);
        setTimeout(() => setCopiedPath(null), 2000);
    };

    useEffect(() => {
        void loadReport();
    }, [loadReport]);



    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {report && report.summary.loopCount === 0 ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                        <AlertTriangle className="w-5 h-5 text-red-600" />
                    )}
                    <div>
                        <h3 className="font-semibold text-sm text-[#1D1F26]">Redirect Manager</h3>
                        <p className="text-xs text-[#5A6A7E]">
                            Detect redirect chains and circular loops.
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
                                {report.totalRedirects}
                            </div>
                            <div className="text-xs text-blue-800">Total Redirects</div>
                        </div>
                        <div className="rounded-md bg-amber-50 border border-amber-200 p-3">
                            <div className="text-2xl font-bold text-amber-900">
                                {report.summary.chainCount}
                            </div>
                            <div className="text-xs text-amber-800">Chains</div>
                        </div>
                        <div className="rounded-md bg-red-50 border border-red-200 p-3">
                            <div className="text-2xl font-bold text-red-900">
                                {report.summary.loopCount}
                            </div>
                            <div className="text-xs text-red-800">Loops ⚠️</div>
                        </div>
                        <div className="rounded-md bg-gray-50 border border-gray-200 p-3">
                            <div className="text-2xl font-bold text-gray-900">
                                {report.summary.avgChainLength.toFixed(1)}
                            </div>
                            <div className="text-xs text-gray-800">Avg Chain Length</div>
                        </div>
                    </div>

                    {/* Status Distribution */}
                    <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                        <h4 className="font-semibold text-xs text-[#5A6A7E] mb-3">
                            Redirect Status Codes
                        </h4>
                        <div className="grid grid-cols-4 gap-2">
                            {Object.entries(report.byStatus).map(([code, count]) => (
                                <div key={code} className="text-center">
                                    <div className="text-sm font-semibold text-[#1D1F26]">
                                        {code}
                                    </div>
                                    <div className="text-sm text-[#5A6A7E] font-mono">{count}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Error Alert: Loops */}
                    {report.summary.loopCount > 0 && (
                        <div className="rounded-md bg-red-50 border border-red-200 p-3">
                            <div className="flex items-start gap-2">
                                <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                                <div className="text-sm text-red-900">
                                    <strong>
                                        {report.summary.loopCount} redirect loop
                                        {report.summary.loopCount !== 1 ? 's' : ''} detected!
                                    </strong>{' '}
                                    These will cause infinite redirects and should be fixed
                                    immediately.
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Redirect Loops */}
                    {report.loops.length > 0 && (
                        <div className="rounded-lg border border-red-200 bg-red-50 overflow-hidden">
                            <div className="bg-red-100 border-b border-red-200 p-3">
                                <h4 className="font-semibold text-xs text-red-900">
                                    🔄 Redirect Loops
                                </h4>
                            </div>
                            <div className="divide-y divide-red-200">
                                {report.loops.map((loop, idx) => (
                                    <div key={idx} className="p-3 space-y-2">
                                        <div className="font-mono text-xs text-red-900 bg-white px-2 py-1 rounded">
                                            {loop.path}
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(loop.path)}
                                                className="ml-2 text-[#5A6A7E] hover:text-[#1D5394]"
                                                title="Copy path"
                                            >
                                                {copiedPath === loop.path ? (
                                                    <Check className="w-3 h-3" />
                                                ) : (
                                                    <Copy className="w-3 h-3" />
                                                )}
                                            </button>
                                        </div>
                                        <div className="space-y-1.5">
                                            {loop.chain.map((redirect, chainIdx) => (
                                                <div
                                                    key={chainIdx}
                                                    className="flex items-center gap-2 text-xs"
                                                >
                                                    <div className="font-mono text-red-800 truncate">
                                                        {redirect.source}
                                                    </div>
                                                    <ChevronRight className="w-3 h-3 text-red-600 flex-shrink-0" />
                                                    <div className="font-mono text-red-800 truncate">
                                                        {redirect.target}
                                                    </div>
                                                    <span className="text-xs text-red-700 font-semibold ml-auto flex-shrink-0">
                                                        {redirect.status}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Redirect Chains */}
                    {report.chains.length > 0 && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 overflow-hidden">
                            <div className="bg-amber-100 border-b border-amber-200 p-3">
                                <h4 className="font-semibold text-xs text-amber-900">
                                    →→ Redirect Chains ({report.chains.length})
                                </h4>
                            </div>
                            <div className="divide-y divide-amber-200 max-h-96 overflow-y-auto">
                                {report.chains.slice(0, 8).map((chain, idx) => (
                                    <div key={idx} className="p-3 space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <div className="font-mono text-xs text-amber-900 truncate flex-1">
                                                {chain.path}
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(chain.path)}
                                                className="ml-2 text-[#5A6A7E] hover:text-[#1D5394]"
                                                title="Copy path"
                                            >
                                                {copiedPath === chain.path ? (
                                                    <Check className="w-3 h-3" />
                                                ) : (
                                                    <Copy className="w-3 h-3" />
                                                )}
                                            </button>
                                            </div>
                                            <span className="text-xs text-amber-700 text-right ml-2">
                                                {chain.length} hop{chain.length !== 1 ? 's' : ''}
                                            </span>
                                        </div>
                                        <div className="space-y-1">
                                            {chain.chain.map((redirect, chainIdx) => (
                                                <div
                                                    key={chainIdx}
                                                    className="flex items-center gap-2 text-xs ml-2"
                                                >
                                                    <ChevronRight className="w-3 h-3 text-amber-600 flex-shrink-0" />
                                                    <div className="font-mono text-amber-800">
                                                        {redirect.source}
                                                    </div>
                                                    <span className="text-xs text-amber-700 font-semibold">
                                                        ({redirect.status})
                                                    </span>
                                                    <span className="text-amber-600">→</span>
                                                    <div className="font-mono text-amber-800">
                                                        {redirect.target}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            {report.chains.length > 8 && (
                                <div className="bg-amber-100 border-t border-amber-200 p-2 text-xs text-center text-amber-900">
                                    +{report.chains.length - 8} more chains
                                </div>
                            )}
                        </div>
                    )}

                    {/* Best Practices */}
                    <div className="rounded-md bg-blue-50 border border-blue-200 p-3 text-xs text-blue-900 space-y-1.5">
                        <div className="font-semibold">Best Practices:</div>
                        <ul className="list-disc list-inside space-y-0.5">
                            <li>Use 301 for permanent redirects, 302 for temporary</li>
                            <li>Avoid redirect chains longer than 2 hops when possible</li>
                            <li>Audit and remove obsolete redirects quarterly</li>
                            <li>Update internal links to skip unnecessary redirects</li>
                        </ul>
                    </div>
                </>
            )}
        </div>
    );
}
