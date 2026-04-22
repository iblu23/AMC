'use client';

import { useCallback, useState } from 'react';
import { Zap, Loader2, RefreshCcw, Gauge } from 'lucide-react';
import { adminApi } from '@/services/adminApi';
import type { PsiPageResult } from '@/services/adminApi/modules/seo';

interface Props { onError?: (msg: string) => void; }

const TEMPLATE_URLS: { label: string; path: string }[] = [
    { label: 'Homepage', path: '/' },
    { label: 'Procedure', path: '/zabiegi/lifting-twarzy' },
    { label: 'Pricing', path: '/cennik' },
    { label: 'Location page', path: '/zabiegi/lifting-twarzy/szczecin' },
    { label: 'Blog / News', path: '/aktualnosci' },
    { label: 'Contact', path: '/konsultacja' },
];

const BASE_URL = 'https://advanced.com.pl';

function scoreColor(score: number): string {
    if (score >= 90) return 'text-green-600';
    if (score >= 50) return 'text-amber-600';
    return 'text-red-600';
}
function scoreBg(score: number): string {
    if (score >= 90) return 'bg-green-50 border-green-200';
    if (score >= 50) return 'bg-amber-50 border-amber-200';
    return 'bg-red-50 border-red-200';
}
function formatMs(ms: number | null): string {
    if (ms === null) return '—';
    if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
    return `${Math.round(ms)}ms`;
}

export default function PageSpeedLivePanel({ onError }: Props) {
    const [results, setResults] = useState<PsiPageResult[]>([]);
    const [loading, setLoading] = useState<string | null>(null);
    const [strategy, setStrategy] = useState<'mobile' | 'desktop'>('mobile');
    const [customUrl, setCustomUrl] = useState('');

    const runTest = useCallback(async (url: string) => {
        const fullUrl = url.startsWith('http') ? url : `${BASE_URL}${url}`;
        setLoading(fullUrl);
        try {
            const res = await adminApi.getPageSpeedLive(fullUrl, strategy);
            if (res.success && res.data) {
                setResults(prev => {
                    const filtered = prev.filter(r => !(r.url === res.data!.url && r.strategy === res.data!.strategy));
                    return [res.data!, ...filtered];
                });
            } else {
                onError?.('PageSpeed test failed — check URL or API key');
            }
        } catch (err) {
            onError?.(err instanceof Error ? err.message : 'PageSpeed test failed');
        } finally { setLoading(null); }
    }, [strategy, onError]);

    const runAll = useCallback(async () => {
        for (const t of TEMPLATE_URLS) {
            await runTest(t.path);
        }
    }, [runTest]);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Gauge className="w-5 h-5 text-[#1D5394]" />
                    <div>
                        <h3 className="font-semibold text-sm text-[#1D1F26]">PageSpeed Insights — Live</h3>
                        <p className="text-xs text-[#5A6A7E]">Pull live scores from PSI/CrUX per template type.</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="flex gap-1 rounded-full border border-[#E2E6EA] bg-white p-0.5">
                        {(['mobile', 'desktop'] as const).map(s => (
                            <button key={s} type="button" onClick={() => setStrategy(s)} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize transition ${strategy === s ? 'bg-[#1D5394] text-white' : 'text-[#5A6A7E] hover:bg-[#F4F6F8]'}`}>{s}</button>
                        ))}
                    </div>
                    <button type="button" onClick={() => void runAll()} disabled={!!loading} className="inline-flex items-center gap-1 rounded-md border border-[#E2E6EA] bg-white px-2 py-1 text-xs hover:bg-[#F4F6F8] disabled:opacity-50">
                        {loading ? <Loader2 className="w-3 h-3 animate-spin" aria-hidden /> : <RefreshCcw className="w-3 h-3" aria-hidden />} Test All
                    </button>
                </div>
            </div>

            {/* Quick Test Buttons */}
            <div className="flex flex-wrap gap-1.5">
                {TEMPLATE_URLS.map(t => (
                    <button key={t.path} type="button" onClick={() => void runTest(t.path)} disabled={!!loading} className="text-xs rounded border border-[#E2E6EA] bg-[#F9FAFB] px-2 py-1 hover:bg-[#E2E6EA] disabled:opacity-50">
                        {loading === `${BASE_URL}${t.path}` ? <Loader2 className="w-3 h-3 animate-spin inline mr-1" /> : <Zap className="w-3 h-3 inline mr-1" />}{t.label}
                    </button>
                ))}
            </div>

            {/* Custom URL */}
            <div className="flex gap-2">
                <input type="text" value={customUrl} onChange={e => setCustomUrl(e.target.value)} placeholder="https://advanced.com.pl/custom-page" className="flex-1 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none" onKeyDown={e => { if (e.key === 'Enter' && customUrl) void runTest(customUrl); }} />
                <button type="button" onClick={() => customUrl && void runTest(customUrl)} disabled={!customUrl || !!loading} className="inline-flex items-center gap-1 rounded-md bg-[#1D5394] px-3 py-1.5 text-sm text-white hover:bg-[#174173] disabled:opacity-50">
                    <Zap className="w-4 h-4" /> Test
                </button>
            </div>

            {/* Results */}
            {results.length > 0 && (
                <div className="rounded-lg border border-[#E2E6EA] bg-white overflow-hidden">
                    <div className="bg-[#F9FAFB] border-b border-[#E2E6EA] p-3">
                        <h4 className="font-semibold text-xs text-[#5A6A7E]">Results</h4>
                    </div>
                    <div className="divide-y divide-[#E2E6EA] max-h-[28rem] overflow-y-auto">
                        {results.map((r, idx) => (
                            <div key={idx} className="p-3 space-y-2">
                                <div className="flex items-center justify-between">
                                    <div className="font-mono text-xs text-[#1D5394] truncate flex-1">{r.url}</div>
                                    <span className="text-xs text-[#5A6A7E] ml-2 uppercase">{r.strategy}</span>
                                </div>
                                <div className="grid grid-cols-5 gap-2">
                                    <div className={`rounded-md border p-2 text-center ${scoreBg(r.performanceScore)}`}>
                                        <div className={`text-lg font-bold ${scoreColor(r.performanceScore)}`}>{r.performanceScore}</div>
                                        <div className="text-[10px] text-[#5A6A7E]">Performance</div>
                                    </div>
                                    <div className="rounded-md border border-[#E2E6EA] bg-[#F9FAFB] p-2 text-center">
                                        <div className="text-sm font-semibold text-[#1D1F26]">{formatMs(r.lcpMs)}</div>
                                        <div className="text-[10px] text-[#5A6A7E]">LCP</div>
                                    </div>
                                    <div className="rounded-md border border-[#E2E6EA] bg-[#F9FAFB] p-2 text-center">
                                        <div className="text-sm font-semibold text-[#1D1F26]">{formatMs(r.fcpMs)}</div>
                                        <div className="text-[10px] text-[#5A6A7E]">FCP</div>
                                    </div>
                                    <div className="rounded-md border border-[#E2E6EA] bg-[#F9FAFB] p-2 text-center">
                                        <div className="text-sm font-semibold text-[#1D1F26]">{r.clsValue !== null ? r.clsValue.toFixed(3) : '—'}</div>
                                        <div className="text-[10px] text-[#5A6A7E]">CLS</div>
                                    </div>
                                    <div className="rounded-md border border-[#E2E6EA] bg-[#F9FAFB] p-2 text-center">
                                        <div className="text-sm font-semibold text-[#1D1F26]">{formatMs(r.tbtMs)}</div>
                                        <div className="text-[10px] text-[#5A6A7E]">TBT</div>
                                    </div>
                                </div>
                                <div className="text-[10px] text-[#8FA0B4]">Fetched: {new Date(r.fetchedAt).toLocaleString()}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Empty State */}
            {results.length === 0 && !loading && (
                <div className="rounded-md bg-blue-50 border border-blue-200 p-3 text-xs text-blue-900">
                    Click a template button or enter a URL to run a live PageSpeed Insights test. Results are fetched live from Google's PSI API — not cached.
                </div>
            )}
        </div>
    );
}
