'use client';

import { useEffect, useState } from 'react';
import {
    AlertTriangle,
    BookOpen,
    Calendar,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    Image,
    Info,
    Link2,
    Loader2,
    RefreshCw,
    Save,
    Search,
    Sparkles,
    Tag,
    XCircle,
} from 'lucide-react';
import { adminApi } from '@/services/adminApi';
import type {
    CannibalizationReport,
    ContentFreshnessResponse,
    ContentSeoConfig,
    FreshnessRow,
    ImageAltRow,
    ImageAltsResponse,
    LinkSuggestion,
    ReadabilityResponse,
    ReadabilityRow,
} from '@/services/adminApi/modules/seo';
import PageSeoEditor from '../editors/PageSeoEditor';
import type { PanelProps } from './types';

export default function ContentSeoPanel({
    locale,
    canManage,
    setStatusMessage,
    setErrorMessage,
    overview,
}: PanelProps) {
    const missingTitles = overview?.summary.totalMissingTitles ?? 0;
    const missingDesc = overview?.summary.totalMissingDescriptions ?? 0;

    const [cannibal, setCannibal] = useState<CannibalizationReport | null>(null);
    const [cannibalLoading, setCannibalLoading] = useState(true);

    const [imageAlts, setImageAlts] = useState<ImageAltsResponse | null>(null);
    const [imageAltsLoading, setImageAltsLoading] = useState(true);

    const [freshness, setFreshness] = useState<ContentFreshnessResponse | null>(null);
    const [freshnessLoading, setFreshnessLoading] = useState(true);

    const [readability, setReadability] = useState<ReadabilityResponse | null>(null);
    const [readabilityLoading, setReadabilityLoading] = useState(true);

    const [seoConfig, setSeoConfig] = useState<ContentSeoConfig | null>(null);
    const [seoConfigSaving, setSeoConfigSaving] = useState(false);

    useEffect(() => {
        setCannibalLoading(true);
        adminApi.getCannibalizationReport()
            .then((r) => { if (r.success && r.data) setCannibal(r.data); })
            .catch(() => {})
            .finally(() => setCannibalLoading(false));

        setImageAltsLoading(true);
        adminApi.getImageAlts()
            .then((r) => { if (r.success && r.data) setImageAlts(r.data); })
            .catch(() => {})
            .finally(() => setImageAltsLoading(false));

        setFreshnessLoading(true);
        adminApi.getContentFreshness()
            .then((r) => { if (r.success && r.data) setFreshness(r.data); })
            .catch(() => {})
            .finally(() => setFreshnessLoading(false));

        setReadabilityLoading(true);
        adminApi.getReadabilityReport()
            .then((r) => { if (r.success && r.data) setReadability(r.data); })
            .catch(() => {})
            .finally(() => setReadabilityLoading(false));

        if (canManage) {
            adminApi.getContentSeoConfig()
                .then((r) => { if (r.success && r.data) setSeoConfig(r.data.config); })
                .catch(() => {});
        }
    }, [canManage]);

    async function handleSaveConfig() {
        if (!seoConfig) return;
        setSeoConfigSaving(true);
        try {
            const r = await adminApi.saveContentSeoConfig(seoConfig);
            if (r.success && r.data) {
                setSeoConfig(r.data.config);
                setStatusMessage('Content SEO config saved.');
                setFreshnessLoading(true);
                adminApi.getContentFreshness()
                    .then((res) => { if (res.success && res.data) setFreshness(res.data); })
                    .catch(() => {})
                    .finally(() => setFreshnessLoading(false));
            } else {
                setErrorMessage('Failed to save config.');
            }
        } catch {
            setErrorMessage('Failed to save config.');
        } finally {
            setSeoConfigSaving(false);
        }
    }

    return (
        <div className="space-y-5">
            {/* ── Summary stats ─────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <Stat label="Missing entity titles" value={missingTitles} tone={missingTitles === 0 ? 'good' : 'warn'} />
                <Stat label="Missing entity descriptions" value={missingDesc} tone={missingDesc === 0 ? 'good' : 'warn'} />
                <Stat label="Duplicate titles" value={overview?.summary.duplicateTitleCount ?? 0} tone={(overview?.summary.duplicateTitleCount ?? 0) === 0 ? 'good' : 'warn'} />
            </div>

            {/* ── Keyword Cannibalization ───────────────────────── */}
            <CannibalizationSection data={cannibal} loading={cannibalLoading} />

            {/* ── Topic Cluster View ────────────────────────────── */}
            {cannibal && !cannibalLoading && <TopicClusterSection report={cannibal} />}

            {/* ── Orphan pages tie-in ──────────────────────────── */}
            <OrphanSection overview={overview} />

            {/* ── Internal-link suggestions ────────────────────── */}
            <LinkSuggestionsSection canManage={canManage} setErrorMessage={setErrorMessage} />

            {/* ── Image alt bulk editor ────────────────────────── */}
            <ImageAltSection
                data={imageAlts}
                loading={imageAltsLoading}
                canManage={canManage}
                setStatusMessage={setStatusMessage}
                setErrorMessage={setErrorMessage}
                onAltSaved={(table, id, altText) => {
                    setImageAlts((prev) => {
                        if (!prev) return prev;
                        return {
                            ...prev,
                            rows: prev.rows.map((r) =>
                                r.table === table && r.id === id
                                    ? { ...r, altText, missingAlt: false }
                                    : r
                            ),
                            missingCount: prev.missingCount - 1,
                        };
                    });
                }}
            />

            {/* ── Readability scores ───────────────────────────── */}
            <ReadabilitySection data={readability} loading={readabilityLoading} />

            {/* ── Content freshness ────────────────────────────── */}
            <FreshnessSection
                data={freshness}
                loading={freshnessLoading}
                config={seoConfig}
                saving={seoConfigSaving}
                canManage={canManage}
                onChange={setSeoConfig}
                onSave={handleSaveConfig}
            />

            {/* ── Semantic coverage / TF-IDF guidance ─────────── */}
            <SemanticGuidanceCard />

            {/* ── Per-entity management + focus keywords ───────── */}
            <div>
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">Per-entity management</h3>
                <p className="text-xs text-[#5A6A7E] mb-3">
                    Title / description copy for procedures, staff, news and patient content is
                    managed in each entity&apos;s own editor.
                </p>
                <div className="flex flex-wrap gap-2">
                    {['#procedures', '#staff', '#news', '#patient-content', '#local-seo', '#prices'].map((h) => (
                        <a key={h} href={h} className="inline-flex items-center gap-2 rounded-full border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm text-[#1D5394] hover:bg-[#F4F6F8]">
                            {h.replace('#', '').replace(/-/g, ' ')}
                        </a>
                    ))}
                </div>
            </div>

            <div>
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">Page-level focus keywords</h3>
                <PageSeoEditor locale={locale} canManage={canManage} sections={['content']} onStatus={setStatusMessage} onError={setErrorMessage} />
            </div>
        </div>
    );
}

// ─── Stat tile ────────────────────────────────────────────────────────────────

function Stat({ label, value, tone }: { label: string; value: number; tone: 'good' | 'warn' }) {
    const cls = tone === 'good'
        ? 'border-[#C6E2C6] bg-[#F4FAF4] text-[#1D5A1D]'
        : 'border-[#F3DFB1] bg-[#FFF9EF] text-[#7A5100]';
    return (
        <div className={`rounded-lg border p-3 ${cls}`}>
            <div className="text-xs font-semibold uppercase opacity-70">{label}</div>
            <div className="text-2xl font-semibold">{value}</div>
        </div>
    );
}

// ─── Collapsible card shell ───────────────────────────────────────────────────

function CollapsibleCard({
    icon: Icon,
    title,
    badge,
    badgeTone,
    defaultOpen = false,
    children,
}: {
    icon: typeof Search;
    title: string;
    badge?: string | number;
    badgeTone?: 'good' | 'warn' | 'error' | 'neutral';
    defaultOpen?: boolean;
    children: React.ReactNode;
}) {
    const [open, setOpen] = useState(defaultOpen);
    const toneMap = {
        good: 'bg-[#E8F3E8] text-[#1D5A1D]',
        warn: 'bg-[#FFF9EF] text-[#7A5100]',
        error: 'bg-[#FDF4F4] text-[#7A1515]',
        neutral: 'bg-[#EEF1F5] text-[#5A6A7E]',
    };
    const badgeCls = badgeTone ? toneMap[badgeTone] : 'bg-[#EEF1F5] text-[#5A6A7E]';
    return (
        <div className="rounded-lg border border-[#E2E6EA] bg-white overflow-hidden">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-[#1D1F26] hover:bg-[#F9FAFB] transition-colors"
                aria-expanded={open}
            >
                <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#1D5394]" aria-hidden />
                    {title}
                    {badge !== undefined && (
                        <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${badgeCls}`}>{badge}</span>
                    )}
                </span>
                {open ? <ChevronUp className="w-4 h-4 text-[#5A6A7E]" aria-hidden /> : <ChevronDown className="w-4 h-4 text-[#5A6A7E]" aria-hidden />}
            </button>
            {open && <div className="border-t border-[#E2E6EA] px-4 pb-4 pt-3">{children}</div>}
        </div>
    );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner({ label }: { label: string }) {
    return (
        <div className="flex items-center gap-2 text-sm text-[#8FA0B4] py-1">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#E2E6EA] border-t-[#1D5394]" />
            {label}
        </div>
    );
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────

function Tip({ text }: { text: string }) {
    const [v, setV] = useState(false);
    return (
        <span className="relative inline-flex">
            <button type="button" onMouseEnter={() => setV(true)} onMouseLeave={() => setV(false)} onFocus={() => setV(true)} onBlur={() => setV(false)} className="text-[#8FA0B4] hover:text-[#5A6A7E]" aria-label="More info">
                <Info className="w-3 h-3" aria-hidden />
            </button>
            {v && (
                <span className="absolute z-10 bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-52 text-xs bg-[#1D1F26] text-white rounded px-2 py-1.5 shadow-lg pointer-events-none leading-relaxed">
                    {text}
                </span>
            )}
        </span>
    );
}

// ─── Keyword Cannibalization ──────────────────────────────────────────────────

function CannibalizationSection({ data, loading }: { data: CannibalizationReport | null; loading: boolean }) {
    const count = data?.groups.length ?? 0;
    return (
        <CollapsibleCard
            icon={Tag}
            title="Keyword cannibalization"
            badge={loading ? '…' : count === 0 ? 'Clean' : count}
            badgeTone={loading ? 'neutral' : count === 0 ? 'good' : 'error'}
            defaultOpen={count > 0}
        >
            {loading && <Spinner label="Scanning keywords…" />}
            {!loading && count === 0 && (
                <p className="text-xs text-[#5A6A7E] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2A7D2A]" aria-hidden /> No keyword conflicts detected across pages, procedures and news.
                </p>
            )}
            {!loading && count > 0 && (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F4F6F8] text-[#5A6A7E] text-xs uppercase tracking-wide">
                            <tr>
                                <th className="text-left px-3 py-2">Keyword</th>
                                <th className="text-left px-3 py-2">Competing pages</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data!.groups.map((g) => (
                                <tr key={g.keyword} className="border-t border-[#E2E6EA] hover:bg-[#F9FAFB]">
                                    <td className="px-3 py-2 font-mono text-xs font-semibold text-[#1D1F26]">{g.keyword}</td>
                                    <td className="px-3 py-2">
                                        <div className="flex flex-wrap gap-1">
                                            {g.pages.map((p) => (
                                                <span key={String(p.entityId)} className="text-xs bg-[#FDF4F4] text-[#7A1515] border border-[#F0C2C2] rounded px-1.5 py-0.5">
                                                    {p.label}
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </CollapsibleCard>
    );
}

// ─── Topic Cluster View ───────────────────────────────────────────────────────

function buildClusters(report: CannibalizationReport): { pillar: string; supporting: string[]; gap: boolean }[] {
    const kwToPages = new Map<string, string[]>();
    for (const g of report.groups) {
        kwToPages.set(g.keyword, g.pages.map((p) => p.label));
    }
    const allKws = Array.from(kwToPages.keys());
    const clusters: { pillar: string; supporting: string[]; gap: boolean }[] = [];
    const used = new Set<string>();

    for (const kw of allKws) {
        if (used.has(kw)) continue;
        const supporting = allKws.filter((k) => k !== kw && (k.includes(kw) || kw.includes(k)));
        if (supporting.length === 0) continue;
        supporting.forEach((k) => used.add(k));
        used.add(kw);
        const coveredEntities = new Set([...(kwToPages.get(kw) ?? []), ...supporting.flatMap((k) => kwToPages.get(k) ?? [])]);
        clusters.push({ pillar: kw, supporting, gap: coveredEntities.size < 3 });
    }
    return clusters;
}

function TopicClusterSection({ report }: { report: CannibalizationReport }) {
    const clusters = buildClusters(report);
    if (clusters.length === 0) return null;
    return (
        <CollapsibleCard icon={BookOpen} title="Topic cluster view" badge={clusters.length} badgeTone="neutral">
            <div className="space-y-3">
                {clusters.map((c) => (
                    <div key={c.pillar} className="rounded border border-[#E2E6EA] p-3">
                        <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-xs font-semibold bg-[#EAF1FB] text-[#1D5394] px-2 py-0.5 rounded">Pillar</span>
                            <span className="text-sm font-semibold text-[#1D1F26] font-mono">{c.pillar}</span>
                            {c.gap && (
                                <span className="text-xs bg-[#FFF9EF] text-[#7A5100] border border-[#F3DFB1] px-1.5 py-0.5 rounded flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" aria-hidden /> Gap detected
                                </span>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-1">
                            {c.supporting.map((s) => (
                                <span key={s} className="text-xs bg-[#F4F6F8] text-[#5A6A7E] border border-[#E2E6EA] rounded px-1.5 py-0.5">{s}</span>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </CollapsibleCard>
    );
}

// ─── Orphan pages tie-in ──────────────────────────────────────────────────────

function OrphanSection({ overview }: { overview: PanelProps['overview'] }) {
    const orphanCount = (overview as unknown as { orphanPages?: number })?.orphanPages ?? 0;
    return (
        <CollapsibleCard
            icon={Link2}
            title="Orphan pages"
            badge={orphanCount === 0 ? 'None' : orphanCount}
            badgeTone={orphanCount === 0 ? 'good' : 'error'}
        >
            {orphanCount === 0 ? (
                <p className="text-xs text-[#5A6A7E] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2A7D2A]" aria-hidden /> No orphan pages detected by the last link-health scan.
                </p>
            ) : (
                <div className="space-y-2">
                    <p className="text-xs text-[#7A5100]">
                        <strong>{orphanCount}</strong> orphan page{orphanCount > 1 ? 's' : ''} found with no inbound internal links. Go to the{' '}
                        <span className="font-semibold text-[#1D5394]">Link Health</span> panel for the full list.
                    </p>
                </div>
            )}
        </CollapsibleCard>
    );
}

// ─── Internal-link suggestions ────────────────────────────────────────────────

function LinkSuggestionsSection({
    canManage,
    setErrorMessage,
}: {
    canManage: boolean;
    setErrorMessage: (msg: string | null) => void;
}) {
    const [entityType, setEntityType] = useState<'procedure' | 'news'>('procedure');
    const [entityId, setEntityId] = useState('');
    const [suggestions, setSuggestions] = useState<LinkSuggestion[]>([]);
    const [provider, setProvider] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [dismissed, setDismissed] = useState<Set<number>>(new Set());

    async function run() {
        const id = parseInt(entityId, 10);
        if (!id) { setErrorMessage('Enter a valid entity ID'); return; }
        setLoading(true);
        setSuggestions([]);
        setDismissed(new Set());
        try {
            const r = await adminApi.getLinkSuggestions({ entityType, entityId: id });
            if (r.success && r.data) {
                setSuggestions(r.data.suggestions);
                setProvider(r.data.provider);
            } else {
                setErrorMessage('Link suggestions failed — check AI API keys.');
            }
        } catch {
            setErrorMessage('Link suggestions failed.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <CollapsibleCard icon={Link2} title="Internal-link suggestions" badge="AI" badgeTone="neutral">
            {!canManage && (
                <p className="text-xs text-[#8FA0B4] italic">Requires manage permission.</p>
            )}
            {canManage && (
                <div className="space-y-3">
                    <div className="flex flex-wrap items-end gap-3">
                        <div>
                            <label className="block text-xs text-[#5A6A7E] mb-1">Entity type</label>
                            <select
                                className="border border-[#E2E6EA] rounded px-2 py-1 text-sm bg-white focus:outline-none focus:border-[#1D5394]"
                                value={entityType}
                                onChange={(e) => setEntityType(e.target.value as 'procedure' | 'news')}
                            >
                                <option value="procedure">Procedure</option>
                                <option value="news">News</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs text-[#5A6A7E] mb-1">Entity ID</label>
                            <input
                                type="number"
                                className="border border-[#E2E6EA] rounded px-2 py-1 text-sm w-24 font-mono focus:outline-none focus:border-[#1D5394]"
                                value={entityId}
                                onChange={(e) => setEntityId(e.target.value)}
                                placeholder="e.g. 12"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => void run()}
                            disabled={loading || !entityId}
                            className="flex items-center gap-1.5 bg-[#1D5394] hover:bg-[#174480] disabled:opacity-50 text-white text-sm px-3 py-1.5 rounded transition-colors"
                        >
                            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden /> : <Sparkles className="w-3.5 h-3.5" aria-hidden />}
                            Suggest links
                        </button>
                    </div>

                    {suggestions.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-xs text-[#5A6A7E]">Provider: <span className="font-mono font-semibold">{provider}</span></p>
                            {suggestions.map((s, i) => dismissed.has(i) ? null : (
                                <div key={i} className="rounded border border-[#D6E4F7] bg-[#F0F6FF] px-3 py-2 flex items-start justify-between gap-2">
                                    <div className="text-xs space-y-0.5">
                                        <div>
                                            <span className="text-[#5A6A7E]">Anchor: </span>
                                            <span className="font-semibold text-[#1D1F26]">&quot;{s.anchor}&quot;</span>
                                            <span className="text-[#5A6A7E] ml-2">→</span>
                                            <span className="font-mono text-[#1D5394] ml-1">{s.targetPath}</span>
                                        </div>
                                        <div className="text-[#5A6A7E] italic">{s.reason}</div>
                                    </div>
                                    <button type="button" onClick={() => setDismissed((prev) => new Set([...prev, i]))} className="text-[#8FA0B4] hover:text-[#5A6A7E] flex-shrink-0" aria-label="Dismiss">
                                        <XCircle className="w-4 h-4" aria-hidden />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {!loading && suggestions.length === 0 && entityId && (
                        <p className="text-xs text-[#8FA0B4] italic">Enter an entity ID and click &quot;Suggest links&quot;.</p>
                    )}
                </div>
            )}
        </CollapsibleCard>
    );
}

// ─── Image Alt Bulk Editor ────────────────────────────────────────────────────

function ImageAltSection({
    data,
    loading,
    canManage,
    setStatusMessage,
    setErrorMessage,
    onAltSaved,
}: {
    data: ImageAltsResponse | null;
    loading: boolean;
    canManage: boolean;
    setStatusMessage: (m: string | null) => void;
    setErrorMessage: (m: string | null) => void;
    onAltSaved: (table: ImageAltRow['table'], id: number, altText: string) => void;
}) {
    const [showAll, setShowAll] = useState(false);
    const [edits, setEdits] = useState<Record<string, string>>({});
    const [savingKey, setSavingKey] = useState<string | null>(null);
    const [suggestingKey, setSuggestingKey] = useState<string | null>(null);

    const rows = data?.rows ?? [];
    const missingRows = rows.filter((r) => r.missingAlt);
    const displayed = showAll ? rows : missingRows;
    const missingCount = data?.missingCount ?? 0;

    function rowKey(r: ImageAltRow) { return `${r.table}:${r.id}`; }

    async function save(r: ImageAltRow) {
        const altText = edits[rowKey(r)] ?? r.altText ?? '';
        if (!altText.trim()) return;
        setSavingKey(rowKey(r));
        try {
            const res = await adminApi.saveImageAlt({ table: r.table, id: r.id, altText: altText.trim() });
            if (res.success) {
                onAltSaved(r.table, r.id, altText.trim());
                setStatusMessage(`Alt saved for ${r.label}`);
            } else {
                setErrorMessage('Failed to save alt text.');
            }
        } catch {
            setErrorMessage('Failed to save alt text.');
        } finally {
            setSavingKey(null);
        }
    }

    async function suggest(r: ImageAltRow) {
        setSuggestingKey(rowKey(r));
        try {
            const res = await adminApi.suggestImageAlt({ imageUrl: r.imageUrl, context: r.label });
            if (res.success && res.data) {
                setEdits((prev) => ({ ...prev, [rowKey(r)]: res.data!.altText }));
            } else {
                setErrorMessage('AI suggestion failed — check GEMINI_API_KEY or HF_TOKEN.');
            }
        } catch {
            setErrorMessage('AI suggestion failed.');
        } finally {
            setSuggestingKey(null);
        }
    }

    return (
        <CollapsibleCard
            icon={Image}
            title="Image alt bulk editor"
            badge={loading ? '…' : missingCount === 0 ? 'All covered' : `${missingCount} missing`}
            badgeTone={loading ? 'neutral' : missingCount === 0 ? 'good' : 'warn'}
            defaultOpen={missingCount > 0}
        >
            {loading && <Spinner label="Loading images…" />}
            {!loading && (
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <p className="text-xs text-[#5A6A7E] flex-1">
                            {missingCount === 0 ? 'All images have alt text.' : `${missingCount} images missing alt text across all content tables.`}
                        </p>
                        <button type="button" onClick={() => setShowAll((v) => !v)} className="text-xs text-[#1D5394] hover:underline">
                            {showAll ? 'Show missing only' : `Show all (${rows.length})`}
                        </button>
                    </div>

                    {displayed.length > 0 && (
                        <div className="overflow-x-auto rounded border border-[#E2E6EA]">
                            <table className="w-full text-xs">
                                <thead className="bg-[#F4F6F8] text-[#5A6A7E] uppercase tracking-wide">
                                    <tr>
                                        <th className="text-left px-3 py-2">Image / label</th>
                                        <th className="text-left px-3 py-2">Table</th>
                                        <th className="text-left px-3 py-2 min-w-[200px]">Alt text</th>
                                        {canManage && <th className="px-3 py-2">Actions</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {displayed.slice(0, 50).map((r) => (
                                        <tr key={rowKey(r)} className={`border-t border-[#E2E6EA] align-top ${r.missingAlt ? 'bg-[#FFFBF0]' : ''}`}>
                                            <td className="px-3 py-2 max-w-[180px] truncate" title={r.label}>
                                                <span className="flex items-center gap-1">
                                                    {r.missingAlt && <AlertTriangle className="w-3 h-3 text-[#B45309] flex-shrink-0" aria-hidden />}
                                                    {r.label}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 font-mono text-[#5A6A7E]">{r.table}</td>
                                            <td className="px-3 py-2">
                                                {canManage ? (
                                                    <input
                                                        type="text"
                                                        className="w-full border border-[#E2E6EA] rounded px-2 py-0.5 text-xs focus:outline-none focus:border-[#1D5394]"
                                                        placeholder="Enter alt text…"
                                                        value={edits[rowKey(r)] ?? (r.altText ?? '')}
                                                        onChange={(e) => setEdits((prev) => ({ ...prev, [rowKey(r)]: e.target.value }))}
                                                    />
                                                ) : (
                                                    <span className="text-[#5A6A7E] italic">{r.altText ?? '—'}</span>
                                                )}
                                            </td>
                                            {canManage && (
                                                <td className="px-3 py-2">
                                                    <div className="flex gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => void suggest(r)}
                                                            disabled={suggestingKey === rowKey(r)}
                                                            className="flex items-center gap-1 text-[#1D5394] hover:text-[#174480] disabled:opacity-50"
                                                            title="AI suggest"
                                                        >
                                                            {suggestingKey === rowKey(r) ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden /> : <Sparkles className="w-3.5 h-3.5" aria-hidden />}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => void save(r)}
                                                            disabled={savingKey === rowKey(r) || !(edits[rowKey(r)] ?? r.altText)}
                                                            className="flex items-center gap-1 text-[#2A7D2A] hover:text-[#1D5A1D] disabled:opacity-40"
                                                            title="Save"
                                                        >
                                                            {savingKey === rowKey(r) ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden /> : <Save className="w-3.5 h-3.5" aria-hidden />}
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {displayed.length > 50 && (
                                <p className="text-xs text-[#8FA0B4] px-3 py-1.5 border-t border-[#E2E6EA]">Showing first 50 of {displayed.length}.</p>
                            )}
                        </div>
                    )}
                </div>
            )}
        </CollapsibleCard>
    );
}

// ─── Readability Section ──────────────────────────────────────────────────────

const GRADE_COLOR: Record<string, string> = {
    'Very Easy': 'text-[#1D5A1D]',
    Easy: 'text-[#2A7D2A]',
    'Fairly Easy': 'text-[#4A8A4A]',
    Standard: 'text-[#5A6A7E]',
    'Fairly Difficult': 'text-[#7A5100]',
    Difficult: 'text-[#A91F1F]',
    'Very Difficult': 'text-[#7A1515]',
};

function ReadabilitySection({ data, loading }: { data: ReadabilityResponse | null; loading: boolean }) {
    const rows = data?.rows ?? [];
    const poorCount = rows.filter((r) => r.score < 50).length;
    return (
        <CollapsibleCard
            icon={BookOpen}
            title="Readability scores (PL Flesch)"
            badge={loading ? '…' : poorCount > 0 ? `${poorCount} difficult` : 'OK'}
            badgeTone={loading ? 'neutral' : poorCount > 0 ? 'warn' : 'good'}
        >
            {loading && <Spinner label="Scoring content…" />}
            {!loading && rows.length === 0 && (
                <p className="text-xs text-[#8FA0B4] italic">No scorable content found.</p>
            )}
            {!loading && rows.length > 0 && (
                <div className="overflow-x-auto rounded border border-[#E2E6EA]">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F4F6F8] text-[#5A6A7E] text-xs uppercase tracking-wide">
                            <tr>
                                <th className="text-left px-3 py-2">Content</th>
                                <th className="text-center px-3 py-2">Score <Tip text="Flesch reading ease (adapted for PL). Higher = easier. 60–70 = standard." /></th>
                                <th className="text-left px-3 py-2">Grade</th>
                                <th className="text-right px-3 py-2">Words</th>
                                <th className="text-right px-3 py-2">Avg words/sent</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(rows as ReadabilityRow[]).map((r) => (
                                <tr key={`${r.entityType}:${r.entityId}`} className="border-t border-[#E2E6EA] hover:bg-[#F9FAFB]">
                                    <td className="px-3 py-2 font-medium text-xs max-w-[200px] truncate" title={r.label}>
                                        {r.label}
                                    </td>
                                    <td className="px-3 py-2 text-center">
                                        <ScoreBar score={r.score} />
                                    </td>
                                    <td className={`px-3 py-2 text-xs font-semibold ${GRADE_COLOR[r.grade] ?? 'text-[#5A6A7E]'}`}>
                                        {r.grade}
                                    </td>
                                    <td className="px-3 py-2 text-right font-mono text-xs">{r.wordCount.toLocaleString()}</td>
                                    <td className="px-3 py-2 text-right font-mono text-xs">{r.avgWordsPerSentence}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </CollapsibleCard>
    );
}

function ScoreBar({ score }: { score: number }) {
    const color = score >= 70 ? 'bg-[#4CAF50]' : score >= 50 ? 'bg-[#FF9800]' : 'bg-[#F44336]';
    return (
        <div className="flex items-center gap-1.5 justify-center">
            <div className="w-16 h-1.5 bg-[#E2E6EA] rounded overflow-hidden">
                <div className={`h-full ${color} rounded`} style={{ width: `${Math.min(100, score)}%` }} />
            </div>
            <span className="text-xs font-mono font-semibold w-8 text-left">{score}</span>
        </div>
    );
}

// ─── Content Freshness Section ────────────────────────────────────────────────

function FreshnessSection({
    data,
    loading,
    config,
    saving,
    canManage,
    onChange,
    onSave,
}: {
    data: ContentFreshnessResponse | null;
    loading: boolean;
    config: ContentSeoConfig | null;
    saving: boolean;
    canManage: boolean;
    onChange: (c: ContentSeoConfig) => void;
    onSave: () => void;
}) {
    const staleCount = data?.staleCount ?? 0;
    const staleRows = (data?.rows ?? []).filter((r) => r.stale);

    return (
        <CollapsibleCard
            icon={Calendar}
            title="Content freshness tracker"
            badge={loading ? '…' : staleCount === 0 ? 'Fresh' : `${staleCount} stale`}
            badgeTone={loading ? 'neutral' : staleCount === 0 ? 'good' : 'warn'}
            defaultOpen={staleCount > 0}
        >
            {loading && <Spinner label="Checking content dates…" />}
            {!loading && (
                <div className="space-y-3">
                    {canManage && config && (
                        <div className="flex items-center gap-3 pb-2 border-b border-[#E2E6EA]">
                            <label className="text-xs text-[#5A6A7E]">Stale threshold (days)</label>
                            <input
                                type="number"
                                min={30}
                                max={730}
                                className="border border-[#E2E6EA] rounded px-2 py-0.5 text-sm font-mono w-20 focus:outline-none focus:border-[#1D5394]"
                                value={config.freshnessThresholdDays}
                                onChange={(e) => onChange({ ...config, freshnessThresholdDays: Number(e.target.value) })}
                            />
                            <button
                                type="button"
                                onClick={onSave}
                                disabled={saving}
                                className="flex items-center gap-1 bg-[#1D5394] hover:bg-[#174480] disabled:opacity-50 text-white text-xs px-2 py-1 rounded"
                            >
                                {saving ? <Loader2 className="w-3 h-3 animate-spin" aria-hidden /> : <Save className="w-3 h-3" aria-hidden />}
                                Save
                            </button>
                        </div>
                    )}

                    {staleCount === 0 ? (
                        <p className="text-xs text-[#5A6A7E] flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#2A7D2A]" aria-hidden />
                            All content updated within the last {data?.thresholdDays ?? 365} days.
                        </p>
                    ) : (
                        <div className="overflow-x-auto rounded border border-[#E2E6EA]">
                            <table className="w-full text-sm">
                                <thead className="bg-[#F4F6F8] text-[#5A6A7E] text-xs uppercase tracking-wide">
                                    <tr>
                                        <th className="text-left px-3 py-2">Content</th>
                                        <th className="text-left px-3 py-2">Type</th>
                                        <th className="text-right px-3 py-2">Last updated</th>
                                        <th className="text-right px-3 py-2">Days ago</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {staleRows.slice(0, 30).map((r: FreshnessRow) => (
                                        <tr key={String(r.entityId)} className="border-t border-[#E2E6EA] hover:bg-[#F9FAFB]">
                                            <td className="px-3 py-2 font-medium text-xs max-w-[200px] truncate" title={r.label}>
                                                <a href={r.path} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#1D5394] hover:underline">
                                                    {r.label}
                                                    <ExternalLink className="w-3 h-3" aria-hidden />
                                                </a>
                                            </td>
                                            <td className="px-3 py-2">
                                                <span className="text-xs bg-[#EEF1F5] text-[#5A6A7E] px-1.5 py-0.5 rounded">{r.entityType}</span>
                                            </td>
                                            <td className="px-3 py-2 text-right font-mono text-xs text-[#5A6A7E]">
                                                {new Date(r.updatedAt).toLocaleDateString()}
                                            </td>
                                            <td className="px-3 py-2 text-right">
                                                <span className="text-xs font-semibold text-[#A91F1F]">{r.daysSinceUpdate}d</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {staleRows.length > 30 && (
                                <p className="text-xs text-[#8FA0B4] px-3 py-1.5 border-t border-[#E2E6EA]">Showing 30 of {staleRows.length}.</p>
                            )}
                        </div>
                    )}
                </div>
            )}
        </CollapsibleCard>
    );
}

// ─── Semantic coverage / TF-IDF guidance ─────────────────────────────────────

const TFIDF_SNIPPET = `# TF-IDF scoring (Python, local)
pip install scikit-learn
python -c "
from sklearn.feature_extraction.text import TfidfVectorizer
docs = [open(f).read() for f in glob.glob('exports/*.txt')]
vect = TfidfVectorizer(max_features=20)
X = vect.fit_transform(docs)
print(vect.get_feature_names_out())
"`;

function SemanticGuidanceCard() {
    const [copied, setCopied] = useState(false);
    function copy() {
        navigator.clipboard.writeText(TFIDF_SNIPPET).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    }
    return (
        <CollapsibleCard icon={Search} title="Semantic coverage & TF-IDF" badge="Guide" badgeTone="neutral">
            <div className="space-y-3">
                <p className="text-xs text-[#5A6A7E]">
                    Live semantic scoring requires a vector database (e.g. pgvector or Pinecone) and embedding calls.
                    Below are the recommended approaches for this site.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded border border-[#D6E4F7] bg-[#F0F6FF] p-3 space-y-1">
                        <p className="text-xs font-semibold text-[#1D1F26] flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-[#1D5394]" aria-hidden /> Embedding similarity
                        </p>
                        <p className="text-xs text-[#5A6A7E]">
                            Use <code className="font-mono bg-[#D6E4F7] px-1 rounded">text-embedding-3-small</code> (OpenAI) or
                            HuggingFace <code className="font-mono bg-[#D6E4F7] px-1 rounded">multilingual-e5-large</code> to embed
                            each procedure page, then cosine-compare against top-10 SERP snippets scraped offline.
                        </p>
                        <a href="https://huggingface.co/intfloat/multilingual-e5-large" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[#1D5394] hover:underline">
                            HF model page <ExternalLink className="w-3 h-3" aria-hidden />
                        </a>
                    </div>
                    <div className="rounded border border-[#D6E4F7] bg-[#F0F6FF] p-3 space-y-1">
                        <p className="text-xs font-semibold text-[#1D1F26] flex items-center gap-1">
                            <RefreshCw className="w-3.5 h-3.5 text-[#1D5394]" aria-hidden /> TF-IDF gap analysis
                        </p>
                        <p className="text-xs text-[#5A6A7E]">
                            Export procedure descriptions as plain text, run TF-IDF via scikit-learn,
                            and compare top-20 terms against competitor pages.
                        </p>
                        <div className="relative mt-1">
                            <pre className="bg-[#1D1F26] text-[#E8EDF2] text-xs rounded p-2 overflow-x-auto leading-relaxed">{TFIDF_SNIPPET}</pre>
                            <button type="button" onClick={copy} className="absolute top-1.5 right-1.5 text-xs bg-[#2D3748] hover:bg-[#3D4758] text-[#A0AEC0] px-1.5 py-0.5 rounded">
                                {copied ? 'Copied!' : 'Copy'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </CollapsibleCard>
    );
}
