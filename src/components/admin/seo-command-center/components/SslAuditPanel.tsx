'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shield, ShieldAlert, RefreshCcw, Loader2, CheckCircle2, AlertTriangle, Lock } from 'lucide-react';
import { adminApi } from '@/services/adminApi';
import type { SslAuditResult } from '@/lib/sslAudit';

interface Props { onError?: (msg: string) => void; }

export default function SslAuditPanel({ onError }: Props) {
    const [report, setReport] = useState<SslAuditResult | null>(null);
    const [loading, setLoading] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminApi.getSslAudit();
            if (res.success && res.data) setReport(res.data);
            else onError?.('Failed to load SSL audit');
        } catch (err) {
            onError?.(err instanceof Error ? err.message : 'Failed to load SSL audit');
        } finally { setLoading(false); }
    }, [onError]);

    useEffect(() => { void load(); }, [load]);

    const statusIcon = report?.overallStatus === 'healthy'
        ? <Shield className="w-5 h-5 text-green-600" />
        : report?.overallStatus === 'warning'
            ? <ShieldAlert className="w-5 h-5 text-amber-600" />
            : <ShieldAlert className="w-5 h-5 text-red-600" />;

    const statusBadge = report?.overallStatus === 'healthy'
        ? 'bg-green-50 text-green-900 border-green-200'
        : report?.overallStatus === 'warning'
            ? 'bg-amber-50 text-amber-900 border-amber-200'
            : 'bg-red-50 text-red-900 border-red-200';

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {report ? statusIcon : <Lock className="w-5 h-5 text-[#5A6A7E]" />}
                    <div>
                        <h3 className="font-semibold text-sm text-[#1D1F26]">SSL Certificate & HSTS</h3>
                        <p className="text-xs text-[#5A6A7E]">Certificate expiry, HSTS header status, and security headers.</p>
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
                    {/* Overall Status */}
                    <div className={`rounded-md border p-3 ${statusBadge}`}>
                        <div className="flex items-center gap-2">
                            {statusIcon}
                            <div className="text-sm font-semibold capitalize">{report.overallStatus}</div>
                            <span className="ml-auto text-xs opacity-75">{report.domain}</span>
                        </div>
                    </div>

                    {/* Certificate Info */}
                    {report.certificate && (
                        <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                            <h4 className="font-semibold text-xs text-[#5A6A7E]">Certificate Details</h4>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div><span className="text-[#5A6A7E]">Subject:</span> <span className="font-mono text-[#1D1F26]">{report.certificate.subject}</span></div>
                                <div><span className="text-[#5A6A7E]">Issuer:</span> <span className="font-mono text-[#1D1F26]">{report.certificate.issuer}</span></div>
                                <div><span className="text-[#5A6A7E]">Valid From:</span> <span className="font-mono text-[#1D1F26]">{new Date(report.certificate.validFrom).toLocaleDateString()}</span></div>
                                <div><span className="text-[#5A6A7E]">Valid To:</span> <span className="font-mono text-[#1D1F26]">{new Date(report.certificate.validTo).toLocaleDateString()}</span></div>
                                <div><span className="text-[#5A6A7E]">Protocol:</span> <span className="font-mono text-[#1D1F26]">{report.certificate.protocol}</span></div>
                                <div>
                                    <span className="text-[#5A6A7E]">Expires In:</span>{' '}
                                    <span className={`font-semibold ${report.certificate.isExpired ? 'text-red-600' : report.certificate.isExpiringSoon ? 'text-amber-600' : 'text-green-600'}`}>
                                        {report.certificate.isExpired ? 'EXPIRED' : `${report.certificate.daysUntilExpiry} days`}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* HSTS Status */}
                    <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                        <h4 className="font-semibold text-xs text-[#5A6A7E]">HSTS Configuration</h4>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="flex items-center gap-1.5">
                                {report.hsts.present ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> : <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                                <span>HSTS Header: <strong>{report.hsts.present ? 'Present' : 'Missing'}</strong></span>
                            </div>
                            {report.hsts.maxAge !== null && (
                                <div><span className="text-[#5A6A7E]">max-age:</span> <span className="font-mono">{report.hsts.maxAge}s ({Math.floor(report.hsts.maxAge / 86400)}d)</span></div>
                            )}
                            <div className="flex items-center gap-1.5">
                                {report.hsts.includeSubDomains ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> : <AlertTriangle className="w-3.5 h-3.5 text-[#5A6A7E]" />}
                                <span>includeSubDomains: <strong>{report.hsts.includeSubDomains ? 'Yes' : 'No'}</strong></span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                {report.hsts.preload ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> : <AlertTriangle className="w-3.5 h-3.5 text-[#5A6A7E]" />}
                                <span>preload: <strong>{report.hsts.preload ? 'Yes' : 'No'}</strong></span>
                            </div>
                        </div>
                        {report.hsts.recommendations.length > 0 && (
                            <div className="rounded-md bg-amber-50 border border-amber-200 p-2 text-xs text-amber-900 space-y-0.5">
                                {report.hsts.recommendations.map((rec, i) => <div key={i}>• {rec}</div>)}
                            </div>
                        )}
                    </div>

                    {/* Security Headers */}
                    <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                        <h4 className="font-semibold text-xs text-[#5A6A7E]">Security Headers</h4>
                        <div className="space-y-1">
                            {Object.entries(report.securityHeaders).map(([key, value]) => (
                                <div key={key} className="flex items-center gap-2 text-xs">
                                    {value ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600 flex-shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />}
                                    <span className="font-mono text-[#1D1F26] w-56 truncate">{key}</span>
                                    <span className={`truncate flex-1 ${value ? 'text-[#5A6A7E]' : 'text-amber-600 italic'}`}>
                                        {value ? (value.length > 60 ? value.slice(0, 60) + '…' : value) : 'Not set'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Issues */}
                    {report.issues.length > 0 && (
                        <div className="space-y-1.5">
                            {report.issues.map((issue, idx) => (
                                <div key={idx} className={`text-xs rounded-md p-2 ${issue.severity === 'critical' ? 'bg-red-50 border border-red-200 text-red-900' : issue.severity === 'warning' ? 'bg-amber-50 border border-amber-200 text-amber-900' : 'bg-blue-50 border border-blue-200 text-blue-900'}`}>
                                    <span className="font-semibold uppercase text-[10px] mr-2">{issue.severity}</span>{issue.message}
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
