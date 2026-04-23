import { useCallback, useEffect, useState } from 'react';
import {
    ExternalLink,
    Loader2,
    Save,
    Eye,
    X,
    Pencil,
    Trash2,
    RotateCcw,
    Download,
    AlertTriangle,
    Info,
    CheckCircle2,
    XCircle,
    Send,
    Filter,
    ShieldCheck,
} from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import type {
    SitemapDryRunResponse,
    SitemapValidateResponse,
    SitemapPingResponse,
} from '@/services/adminApi/modules/seo';
import {
    CHANGEFREQ_VALUES,
    LASTMOD_STRATEGIES,
    SITEMAP_SEGMENTS,
    createDefaultSitemapConfig,
    normalizeSitemapConfig,
    type Changefreq,
    type SitemapConfig,
    type SitemapSegment,
} from '@/lib/globalSeoConfig';

import type { PanelProps } from './types';

const PREVIEWABLE_SEGMENTS = ['pl', 'en', 'de', 'news-sitemap', 'image-sitemap', 'video-sitemap'] as const;
type PreviewableSegment = (typeof PREVIEWABLE_SEGMENTS)[number];

function isPreviewable(seg: string): seg is PreviewableSegment {
    return (PREVIEWABLE_SEGMENTS as readonly string[]).includes(seg);
}

const LASTMOD_HINTS: Record<string, string> = {
    updatedAt: 'Uses the database updated_at timestamp. Most accurate when your CMS tracks real edits.',
    publishedAt: 'Uses published_at date. Good for news/blog where publish date matters.',
    now: 'Sets lastmod to the current date on every regeneration. Google distrusts this pattern.',
    contentHash: 'Only updates lastmod when content actually changes (via updated_at). Most trustworthy signal for Google.',
};

export default function SitemapPanel({
    canManage,
    sitemap,
    refreshAll,
    setStatusMessage,
    setErrorMessage,
}: PanelProps) {
    const [config, setConfig] = useState<SitemapConfig>(() =>
        sitemap ? normalizeSitemapConfig(sitemap.config) : createDefaultSitemapConfig()
    );
    const [saving, setSaving] = useState(false);
    const [previewSegment, setPreviewSegment] = useState<PreviewableSegment | null>(null);

    const [excludeDraft, setExcludeDraft] = useState('');
    const [dryRunLoading, setDryRunLoading] = useState(false);
    const [dryRunResult, setDryRunResult] = useState<SitemapDryRunResponse | null>(null);
    const [dryRunSegment, setDryRunSegment] = useState('pl');

    const [validating, setValidating] = useState(false);
    const [validationResult, setValidationResult] = useState<SitemapValidateResponse | null>(null);

    const [pinging, setPinging] = useState(false);
    const [pingResult, setPingResult] = useState<SitemapPingResponse | null>(null);

    useEffect(() => {
        if (sitemap) {
            const normalized = normalizeSitemapConfig(sitemap.config);
            setConfig(normalized);
            setExcludeDraft(normalized.excludePatterns.join('\n'));
        }
    }, [sitemap]);

    const toggleSegment = (seg: SitemapSegment) => {
        setConfig((prev) => {
            const enabled = new Set(prev.enabledSegments);
            if (enabled.has(seg)) enabled.delete(seg);
            else enabled.add(seg);
            return {
                ...prev,
                enabledSegments: SITEMAP_SEGMENTS.filter((s) => enabled.has(s)),
            };
        });
    };

    const handleSave = async () => {
        if (!canManage) return;
        setSaving(true);
        try {
            const res = await adminApi.updateSitemapConfig(config);
            if (res.success) {
                setStatusMessage('Sitemap configuration saved');
                await refreshAll();
            } else {
                setErrorMessage(res.error ?? 'Failed to save sitemap config');
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Failed to save sitemap config');
        } finally {
            setSaving(false);
        }
    };

    const total = sitemap?.total ?? 0;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Stat label="Total URLs" value={total} />
                <Stat
                    label="Enabled segments"
                    value={`${config.enabledSegments.length}/${SITEMAP_SEGMENTS.length}`}
                />
                <Stat label="Last-mod strategy" value={config.lastmodStrategy} />
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#1D1F26]">Segments</h3>
                <p className="text-xs text-[#5A6A7E]">
                    Each segment maps to a section of the sitemap. Disable to hide it from the
                    generated sitemap entirely. Click <Eye className="inline h-3.5 w-3.5" aria-hidden /> to
                    preview &amp; edit the XML.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {SITEMAP_SEGMENTS.map((seg) => {
                        const enabled = config.enabledSegments.includes(seg);
                        const count = sitemap?.counts[seg] ?? 0;
                        const canPreview = isPreviewable(seg);
                        return (
                            <div
                                key={seg}
                                className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                                    enabled
                                        ? 'border-[#C6E2C6] bg-[#F4FAF4]'
                                        : 'border-[#E2E6EA] bg-white'
                                }`}
                            >
                                <label className="flex items-center gap-2 flex-1 cursor-pointer min-w-0">
                                    <input
                                        type="checkbox"
                                        checked={enabled}
                                        onChange={() => toggleSegment(seg)}
                                        disabled={!canManage}
                                    />
                                    <span className="font-medium text-[#1D1F26] truncate flex-1">
                                        {seg}
                                    </span>
                                    <span className="text-xs text-[#5A6A7E] flex-shrink-0">
                                        {count} URLs
                                    </span>
                                </label>
                                {canPreview ? (
                                    <button
                                        type="button"
                                        onClick={() => setPreviewSegment(seg)}
                                        className="flex-shrink-0 rounded p-1 text-[#1D5394] hover:bg-[#EAF1FB] transition"
                                        title={`Preview & edit ${seg} sitemap XML`}
                                        aria-label={`Preview ${seg} sitemap`}
                                    >
                                        <Eye className="h-4 w-4" aria-hidden />
                                    </button>
                                ) : null}
                            </div>
                        );
                    })}
                </div>
            </div>

            {!config.priorityWarningDismissed ? (
                <div className="flex items-start gap-3 rounded-lg border border-[#F5D6A0] bg-[#FFFAED] p-4">
                    <Info className="w-5 h-5 text-[#B66E00] flex-shrink-0 mt-0.5" aria-hidden />
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#7A5100]">
                            Priority is largely ignored by Google
                        </p>
                        <p className="text-xs text-[#9A7B3C] mt-1">
                            Google has stated that <code className="bg-[#F5EDDA] px-1 rounded">{'<priority>'}</code> is
                            not a ranking signal. Focus on <strong>lastmod accuracy</strong> and content quality instead.
                            Priority overrides are still available below but carry minimal SEO weight.
                        </p>
                    </div>
                    {canManage ? (
                        <button
                            type="button"
                            onClick={() => setConfig((prev) => ({ ...prev, priorityWarningDismissed: true }))}
                            className="flex-shrink-0 rounded p-1 text-[#B66E00] hover:bg-[#F5EDDA] transition"
                            aria-label="Dismiss priority warning"
                        >
                            <X className="w-4 h-4" aria-hidden />
                        </button>
                    ) : null}
                </div>
            ) : null}

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#1D1F26]">Last-mod strategy</h3>
                <div className="flex flex-wrap gap-2">
                    {LASTMOD_STRATEGIES.map((strategy) => (
                        <div key={strategy} className="group relative">
                            <button
                                type="button"
                                onClick={() => setConfig((prev) => ({ ...prev, lastmodStrategy: strategy }))}
                                disabled={!canManage}
                                aria-pressed={config.lastmodStrategy === strategy}
                                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                                    config.lastmodStrategy === strategy
                                        ? 'bg-[#1D5394] text-white border-[#1D5394]'
                                        : 'bg-white text-[#1D5394] border-[#E2E6EA] hover:bg-[#F4F6F8]'
                                } ${strategy === 'now' ? 'ring-1 ring-amber-300' : ''}`}
                            >
                                {strategy}
                            </button>
                            <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:block w-56 z-10">
                                <div className="rounded-md bg-[#1D1F26] text-white text-xs px-3 py-2 shadow-lg">
                                    {LASTMOD_HINTS[strategy] ?? ''}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                {config.lastmodStrategy === 'now' ? (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                        Google stopped trusting lastmod when it is set to &ldquo;today&rdquo; for every URL.
                        Consider <strong>updatedAt</strong> or <strong>contentHash</strong> for better crawl efficiency.
                    </p>
                ) : null}
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#1D1F26]">Changefreq overrides</h3>
                <p className="text-xs text-[#5A6A7E]">
                    Set the change frequency hint per segment. Defaults to &ldquo;weekly&rdquo; for index pages and &ldquo;monthly&rdquo; for detail pages.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {SITEMAP_SEGMENTS.map((seg) => (
                        <div key={seg} className="flex items-center gap-2">
                            <span className="text-xs font-medium text-[#1D1F26] w-28 truncate">{seg}</span>
                            <select
                                value={config.changefreqOverrides[seg] ?? ''}
                                onChange={(e) => {
                                    const val = e.target.value as Changefreq | '';
                                    setConfig((prev) => {
                                        const next = { ...prev.changefreqOverrides };
                                        if (val) next[seg] = val as Changefreq;
                                        else delete next[seg];
                                        return { ...prev, changefreqOverrides: next };
                                    });
                                }}
                                disabled={!canManage}
                                className="flex-1 rounded-md border border-[#E2E6EA] bg-white px-2 py-1 text-xs text-[#1D1F26] focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none"
                            >
                                <option value="">default</option>
                                {CHANGEFREQ_VALUES.map((cf) => (
                                    <option key={cf} value={cf}>{cf}</option>
                                ))}
                            </select>
                        </div>
                    ))}
                </div>
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-[#1D5394]" aria-hidden />
                    <h3 className="text-sm font-semibold text-[#1D1F26]">Exclude rules</h3>
                </div>
                <p className="text-xs text-[#5A6A7E]">
                    Glob patterns (e.g. <code className="bg-[#F4F6F8] px-1 rounded">*/admin/*</code>) or regex
                    (prefix <code className="bg-[#F4F6F8] px-1 rounded">/regex:</code>). One pattern per line.
                </p>
                <textarea
                    value={excludeDraft}
                    onChange={(e) => {
                        setExcludeDraft(e.target.value);
                        setConfig((prev) => ({
                            ...prev,
                            excludePatterns: e.target.value.split('\n').map((l) => l.trim()).filter(Boolean),
                        }));
                    }}
                    disabled={!canManage}
                    rows={4}
                    spellCheck={false}
                    placeholder="*/admin/*&#10;/regex:^https?://.*\.pdf$"
                    className="w-full rounded-lg border border-[#E2E6EA] bg-[#FAFBFC] px-3 py-2 font-mono text-xs text-[#1D1F26] focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none resize-none"
                />
                <div className="flex items-center gap-2">
                    <select
                        value={dryRunSegment}
                        onChange={(e) => setDryRunSegment(e.target.value)}
                        className="rounded-md border border-[#E2E6EA] bg-white px-2 py-1 text-xs"
                    >
                        {['pl', 'en', 'de', 'news-sitemap', 'image-sitemap', 'video-sitemap'].map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                    <button
                        type="button"
                        disabled={dryRunLoading}
                        onClick={async () => {
                            setDryRunLoading(true);
                            setDryRunResult(null);
                            try {
                                const patterns = excludeDraft.split('\n').map((l) => l.trim()).filter(Boolean);
                                const res = await adminApi.sitemapDryRun(dryRunSegment, patterns);
                                if (res.success && res.data) setDryRunResult(res.data);
                                else setErrorMessage(res.error ?? 'Dry-run failed');
                            } catch (err) {
                                setErrorMessage(err instanceof Error ? err.message : 'Dry-run failed');
                            } finally {
                                setDryRunLoading(false);
                            }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-xs hover:bg-[#F4F6F8] disabled:opacity-50"
                    >
                        {dryRunLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden /> : <Eye className="w-3.5 h-3.5" aria-hidden />}
                        Dry-run preview
                    </button>
                </div>
                {dryRunResult ? (
                    <div className="rounded-md border border-[#E2E6EA] bg-[#FAFBFC] p-3 space-y-2">
                        <div className="flex gap-4 text-xs">
                            <span>Total: <strong>{dryRunResult.total}</strong></span>
                            <span>Remaining: <strong className="text-green-700">{dryRunResult.remaining}</strong></span>
                            <span>Excluded: <strong className="text-red-700">{dryRunResult.excludedCount}</strong></span>
                        </div>
                        {dryRunResult.excludedUrls.length > 0 ? (
                            <details className="text-xs">
                                <summary className="cursor-pointer text-[#1D5394] font-medium">Excluded URLs ({dryRunResult.excludedUrls.length})</summary>
                                <ul className="mt-1 max-h-40 overflow-y-auto space-y-0.5 font-mono text-[#5A6A7E]">
                                    {dryRunResult.excludedUrls.map((u, i) => <li key={i} className="truncate">{u}</li>)}
                                </ul>
                            </details>
                        ) : null}
                    </div>
                ) : null}
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#1D5394]" aria-hidden />
                    <h3 className="text-sm font-semibold text-[#1D1F26]">Sitemap validation</h3>
                </div>
                <p className="text-xs text-[#5A6A7E]">
                    Check XML well-formedness, URL count (max 50k), file size (max 50MB), HTTPS-only URLs, duplicates, and lastmod format.
                </p>
                <button
                    type="button"
                    disabled={validating}
                    onClick={async () => {
                        setValidating(true);
                        setValidationResult(null);
                        try {
                            const res = await adminApi.validateSitemap({ all: true });
                            if (res.success && res.data) setValidationResult(res.data);
                            else setErrorMessage(res.error ?? 'Validation failed');
                        } catch (err) {
                            setErrorMessage(err instanceof Error ? err.message : 'Validation failed');
                        } finally {
                            setValidating(false);
                        }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-xs hover:bg-[#F4F6F8] disabled:opacity-50"
                >
                    {validating ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden /> : <ShieldCheck className="w-3.5 h-3.5" aria-hidden />}
                    Validate all segments
                </button>
                {validationResult?.segments ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {Object.entries(validationResult.segments).map(([seg, result]) => (
                            <div
                                key={seg}
                                className={`rounded-md border p-3 text-xs ${
                                    result.valid
                                        ? 'border-green-200 bg-green-50'
                                        : 'border-red-200 bg-red-50'
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    {result.valid
                                        ? <CheckCircle2 className="w-4 h-4 text-green-600" aria-hidden />
                                        : <XCircle className="w-4 h-4 text-red-600" aria-hidden />}
                                    <span className="font-semibold">{seg}</span>
                                    <span className="text-[#5A6A7E] ml-auto">{result.urlCount} URLs &middot; {(result.byteSize / 1024).toFixed(0)} KB</span>
                                </div>
                                {result.issues.length > 0 ? (
                                    <ul className="mt-2 space-y-1">
                                        {result.issues.map((issue, i) => (
                                            <li key={i} className={issue.severity === 'error' ? 'text-red-800' : 'text-amber-800'}>
                                                [{issue.severity}] {issue.code}: {issue.message}
                                                {issue.detail ? <span className="block text-[10px] opacity-75 truncate">{issue.detail}</span> : null}
                                            </li>
                                        ))}
                                    </ul>
                                ) : null}
                            </div>
                        ))}
                    </div>
                ) : null}
                {validationResult?.allValid !== undefined ? (
                    <div className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium ${
                        validationResult.allValid
                            ? 'bg-green-50 text-green-800 border border-green-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                    }`}>
                        {validationResult.allValid
                            ? <><CheckCircle2 className="w-4 h-4" aria-hidden /> All segments valid</>
                            : <><XCircle className="w-4 h-4" aria-hidden /> Some segments have issues</>}
                    </div>
                ) : null}
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-[#1D5394]" aria-hidden />
                    <h3 className="text-sm font-semibold text-[#1D1F26]">Bing IndexNow</h3>
                </div>
                <p className="text-xs text-[#5A6A7E]">
                    Submit your sitemap URLs to Bing/Yandex/etc. via IndexNow for faster indexing.
                    Google deprecated their ping endpoint in 2023; only IndexNow is supported.
                </p>
                <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 cursor-pointer text-xs">
                        <input
                            type="checkbox"
                            checked={config.bingIndexNowEnabled}
                            onChange={(e) => setConfig((prev) => ({ ...prev, bingIndexNowEnabled: e.target.checked }))}
                            disabled={!canManage}
                        />
                        Enable IndexNow
                    </label>
                </div>
                {config.bingIndexNowEnabled ? (
                    <div className="space-y-2">
                        <label className="block text-xs font-medium text-[#1D1F26]">
                            API Key
                            <input
                                type="text"
                                value={config.bingIndexNowApiKey}
                                onChange={(e) => setConfig((prev) => ({ ...prev, bingIndexNowApiKey: e.target.value }))}
                                disabled={!canManage}
                                placeholder="Your IndexNow API key"
                                className="mt-1 block w-full rounded-md border border-[#E2E6EA] bg-[#FAFBFC] px-3 py-1.5 text-xs font-mono focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none"
                            />
                        </label>
                        <button
                            type="button"
                            disabled={pinging || !config.bingIndexNowApiKey}
                            onClick={async () => {
                                setPinging(true);
                                setPingResult(null);
                                try {
                                    const res = await adminApi.pingSitemapIndexNow();
                                    if (res.success && res.data) {
                                        setPingResult(res.data);
                                        if (res.data.success) setStatusMessage(`IndexNow: ${res.data.message}`);
                                        else setErrorMessage(`IndexNow: ${res.data.message}`);
                                    } else {
                                        setErrorMessage(res.error ?? 'IndexNow ping failed');
                                    }
                                } catch (err) {
                                    setErrorMessage(err instanceof Error ? err.message : 'IndexNow ping failed');
                                } finally {
                                    setPinging(false);
                                }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#1D5394] px-3 py-1.5 text-xs text-white hover:bg-[#174173] disabled:opacity-50"
                        >
                            {pinging ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden /> : <Send className="w-3.5 h-3.5" aria-hidden />}
                            Ping now
                        </button>
                        {pingResult ? (
                            <div className={`text-xs rounded-md px-3 py-2 ${
                                pingResult.success
                                    ? 'bg-green-50 border border-green-200 text-green-800'
                                    : 'bg-red-50 border border-red-200 text-red-800'
                            }`}>
                                {pingResult.message} ({pingResult.urlCount} URLs, HTTP {pingResult.status})
                            </div>
                        ) : null}
                    </div>
                ) : null}
            </div>

            <div className="flex items-center justify-between gap-3">
                <a
                    className="inline-flex items-center gap-1 text-sm text-[#1D5394] hover:underline"
                    href="/sitemap.xml"
                    target="_blank"
                    rel="noreferrer"
                >
                    Open live /sitemap.xml <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                </a>
                <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={!canManage || saving}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1D5394] px-3 py-1.5 text-sm text-white hover:bg-[#174173] disabled:opacity-50"
                >
                    {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    ) : (
                        <Save className="w-4 h-4" aria-hidden />
                    )}
                    Save sitemap config
                </button>
            </div>

            {previewSegment ? (
                <SitemapPreviewModal
                    segment={previewSegment}
                    canManage={canManage}
                    onClose={() => setPreviewSegment(null)}
                    onStatus={setStatusMessage}
                    onError={setErrorMessage}
                />
            ) : null}
        </div>
    );
}

function Stat({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="rounded-lg border border-[#E2E6EA] bg-white p-3">
            <div className="text-xs font-semibold uppercase text-[#5A6A7E]">{label}</div>
            <div className="text-2xl font-semibold text-[#1D1F26]">{value}</div>
        </div>
    );
}

// ─── Sitemap Preview / Edit Modal ────────────────────────────────────────────

interface SitemapPreviewModalProps {
    segment: PreviewableSegment;
    canManage: boolean;
    onClose: () => void;
    onStatus: (msg: string | null) => void;
    onError: (msg: string | null) => void;
}

function SitemapPreviewModal({
    segment,
    canManage,
    onClose,
    onStatus,
    onError,
}: SitemapPreviewModalProps) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [generatedXml, setGeneratedXml] = useState('');
    const [customXml, setCustomXml] = useState<string | null>(null);
    const [hasCustomOverride, setHasCustomOverride] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [draft, setDraft] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        onError(null);
        try {
            const res = await adminApi.previewSitemapXml(segment);
            if (res.success && res.data) {
                setGeneratedXml(res.data.generatedXml);
                setCustomXml(res.data.customXml);
                setHasCustomOverride(res.data.hasCustomOverride);
                setDraft(res.data.customXml ?? res.data.generatedXml);
            }
        } catch (err) {
            onError(err instanceof Error ? err.message : 'Failed to load sitemap preview');
        } finally {
            setLoading(false);
        }
    }, [segment, onError]);

    useEffect(() => {
        void load();
    }, [load]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const handleSaveCustom = async () => {
        if (!canManage) return;
        const trimmed = draft.trim();
        if (!trimmed) {
            onError('XML content cannot be empty');
            return;
        }
        setSaving(true);
        onError(null);
        try {
            const res = await adminApi.saveCustomSitemapXml(segment, trimmed);
            if (res.success) {
                setCustomXml(trimmed);
                setHasCustomOverride(true);
                setEditMode(false);
                onStatus(`Custom XML saved for ${segment} sitemap`);
            } else {
                onError(res.error ?? 'Failed to save custom XML');
            }
        } catch (err) {
            onError(err instanceof Error ? err.message : 'Failed to save custom XML');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteCustom = async () => {
        if (!canManage) return;
        if (
            typeof window !== 'undefined' &&
            !window.confirm(
                `Remove the custom XML override for "${segment}"? The auto-generated sitemap will be used.`
            )
        ) {
            return;
        }
        setDeleting(true);
        onError(null);
        try {
            const res = await adminApi.deleteCustomSitemapXml(segment);
            if (res.success) {
                setCustomXml(null);
                setHasCustomOverride(false);
                setDraft(generatedXml);
                setEditMode(false);
                onStatus(`Custom override removed for ${segment} sitemap`);
            }
        } catch (err) {
            onError(err instanceof Error ? err.message : 'Failed to remove custom override');
        } finally {
            setDeleting(false);
        }
    };

    const handleDownload = () => {
        const xml = hasCustomOverride && customXml ? customXml : generatedXml;
        const blob = new Blob([xml], { type: 'application/xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sitemap-${segment}.xml`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    const activeXml = editMode ? draft : hasCustomOverride && customXml ? customXml : generatedXml;
    const lineCount = activeXml.split('\n').length;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
            role="dialog"
            aria-modal="true"
            aria-label={`Sitemap preview: ${segment}`}
        >
            <div className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl border border-[#E2E6EA] bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#E2E6EA] px-6 py-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <Eye className="h-5 w-5 text-[#1D5394] flex-shrink-0" aria-hidden />
                        <div className="min-w-0">
                            <h3 className="text-base font-semibold text-[#1D1F26] truncate">
                                Sitemap XML — {segment}
                            </h3>
                            <p className="text-xs text-[#5A6A7E]">
                                {hasCustomOverride ? (
                                    <span className="text-[#7A5100] font-medium">
                                        Using custom override
                                    </span>
                                ) : (
                                    'Auto-generated from database'
                                )}
                                {' · '}
                                {lineCount} lines
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-[#5A6A7E] hover:bg-[#F4F6F8] transition"
                        aria-label="Close preview"
                    >
                        <X className="h-5 w-5" aria-hidden />
                    </button>
                </div>

                {hasCustomOverride ? (
                    <div className="flex items-center gap-2 border-b border-[#E2E6EA] bg-[#FFF9EF] px-6 py-2">
                        <AlertTriangle className="h-4 w-4 text-[#B66E00] flex-shrink-0" aria-hidden />
                        <span className="text-xs text-[#7A5100]">
                            This sitemap uses a custom override. The auto-generated version is hidden.
                        </span>
                    </div>
                ) : null}

                <div className="flex items-center gap-2 border-b border-[#E2E6EA] px-6 py-3">
                    <button
                        type="button"
                        onClick={() => void load()}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-xs hover:bg-[#F4F6F8] disabled:opacity-50"
                    >
                        <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden />
                        Regenerate
                    </button>

                    <button
                        type="button"
                        onClick={handleDownload}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-xs hover:bg-[#F4F6F8] disabled:opacity-50"
                    >
                        <Download className="w-3.5 h-3.5" aria-hidden />
                        Download XML
                    </button>

                    <div className="flex-1" />

                    {canManage && !editMode ? (
                        <button
                            type="button"
                            onClick={() => {
                                setDraft(hasCustomOverride && customXml ? customXml : generatedXml);
                                setEditMode(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#CFE0F5] bg-[#EAF1FB] px-3 py-1.5 text-xs font-medium text-[#1D5394] hover:bg-[#DAE7F5]"
                        >
                            <Pencil className="w-3.5 h-3.5" aria-hidden />
                            Edit XML
                        </button>
                    ) : null}

                    {canManage && editMode ? (
                        <>
                            <button
                                type="button"
                                onClick={() => setEditMode(false)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-xs hover:bg-[#F4F6F8]"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleSaveCustom()}
                                disabled={saving}
                                className="inline-flex items-center gap-1.5 rounded-md bg-[#1D5394] px-3 py-1.5 text-xs text-white hover:bg-[#174173] disabled:opacity-50"
                            >
                                {saving ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden />
                                ) : (
                                    <Save className="w-3.5 h-3.5" aria-hidden />
                                )}
                                Save as custom override
                            </button>
                        </>
                    ) : null}

                    {canManage && hasCustomOverride && !editMode ? (
                        <button
                            type="button"
                            onClick={() => void handleDeleteCustom()}
                            disabled={deleting}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#F0C2C2] bg-white px-3 py-1.5 text-xs text-[#A91F1F] hover:bg-[#FDF4F4] disabled:opacity-50"
                        >
                            {deleting ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden />
                            ) : (
                                <Trash2 className="w-3.5 h-3.5" aria-hidden />
                            )}
                            Remove override
                        </button>
                    ) : null}
                </div>

                <div className="flex-1 overflow-auto p-4">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-16 text-[#5A6A7E]">
                            <Loader2 className="h-8 w-8 animate-spin text-[#1D5394]" aria-hidden />
                            <p className="mt-3 text-sm">Generating sitemap XML…</p>
                        </div>
                    ) : editMode ? (
                        <textarea
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            spellCheck={false}
                            className="w-full h-[60vh] min-h-[300px] rounded-lg border border-[#E2E6EA] bg-[#FAFBFC] px-4 py-3 font-mono text-xs leading-relaxed text-[#1D1F26] focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none resize-none"
                        />
                    ) : (
                        <pre className="w-full overflow-x-auto rounded-lg border border-[#E2E6EA] bg-[#FAFBFC] px-4 py-3 font-mono text-xs leading-relaxed text-[#1D1F26] whitespace-pre select-all">
                            {activeXml}
                        </pre>
                    )}
                </div>
            </div>
        </div>
    );
}
