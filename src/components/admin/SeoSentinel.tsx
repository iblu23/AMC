'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Copy, TrafficCone } from 'lucide-react';
import {
    buildSeoSentinelReport,
    type SeoSentinelInput,
    type SeoSentinelReport,
} from '@/lib/seoSentinel';

interface SeoSentinelProps {
    input: SeoSentinelInput;
    onReportChange?: (report: SeoSentinelReport) => void;
    className?: string;
}

const trafficStyles = {
    red: {
        dot: 'bg-red-500',
        text: 'text-red-700',
        ring: 'ring-red-200',
        bg: 'bg-red-50',
        bar: 'bg-red-500',
    },
    yellow: {
        dot: 'bg-amber-500',
        text: 'text-amber-700',
        ring: 'ring-amber-200',
        bg: 'bg-amber-50',
        bar: 'bg-amber-500',
    },
    green: {
        dot: 'bg-emerald-500',
        text: 'text-emerald-700',
        ring: 'ring-emerald-200',
        bg: 'bg-emerald-50',
        bar: 'bg-emerald-500',
    },
} as const;

export default function SeoSentinel({ input, onReportChange, className }: SeoSentinelProps) {
    const report = useMemo(() => buildSeoSentinelReport(input), [input]);
    const [copied, setCopied] = useState<'schema' | 'hreflang' | null>(null);

    useEffect(() => {
        onReportChange?.(report);
    }, [onReportChange, report]);

    const palette = trafficStyles[report.level];

    const handleCopy = async (kind: 'schema' | 'hreflang') => {
        const text = kind === 'schema' ? report.schemaSnippet : report.hreflangSnippet;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(kind);
            window.setTimeout(() => setCopied(null), 1800);
        } catch {
            setCopied(null);
        }
    };

    return (
        <aside className={`rounded-xl border border-[#E2E6EA] p-4 ${className ?? ''}`}>
            <div className={`rounded-lg p-3 ring-1 ${palette.bg} ${palette.ring}`}>
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <TrafficCone size={16} className={palette.text} />
                        <span className="text-sm font-semibold text-[#1A2332]">SEO Sentinel</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span
                            className={`h-2.5 w-2.5 rounded-full ${palette.dot}`}
                            aria-hidden="true"
                        />
                        <span className={`text-sm font-bold ${palette.text}`}>{report.score}%</span>
                    </div>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/70">
                    <div
                        className={`h-full ${palette.bar} transition-all`}
                        style={{ width: `${report.score}%` }}
                    />
                </div>
            </div>

            <div className="mt-3 space-y-2">
                {report.checks.map((check) => (
                    <div
                        key={check.id}
                        className="rounded-lg border border-[#E8ECF0] bg-white px-3 py-2"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-medium text-[#1A2332]">
                                {check.label}
                            </span>
                            {check.status === 'pass' ? (
                                <CheckCircle2 size={14} className="text-emerald-600" />
                            ) : (
                                <AlertCircle
                                    size={14}
                                    className={
                                        check.status === 'error' ? 'text-red-600' : 'text-amber-600'
                                    }
                                />
                            )}
                        </div>
                        <p
                            className={`mt-1 text-xs ${
                                check.status === 'error'
                                    ? 'text-red-700'
                                    : check.status === 'warning'
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                            }`}
                        >
                            {check.message}
                        </p>
                    </div>
                ))}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                    type="button"
                    onClick={() => void handleCopy('schema')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DDE2E8] px-3 py-2 text-xs font-medium text-[#1D5394] hover:bg-[#F0F4F8]"
                >
                    <Copy size={12} />
                    {copied === 'schema' ? 'Copied Schema' : 'Copy Schema Snippet'}
                </button>
                <button
                    type="button"
                    onClick={() => void handleCopy('hreflang')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DDE2E8] px-3 py-2 text-xs font-medium text-[#1D5394] hover:bg-[#F0F4F8]"
                >
                    <Copy size={12} />
                    {copied === 'hreflang' ? 'Copied Hreflang' : 'Copy Hreflang Snippet'}
                </button>
            </div>

            {!report.canPublish && (
                <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-200">
                    Publish is blocked until critical SEO checks are fixed.
                </p>
            )}
        </aside>
    );
}
