import { useEffect, useState } from 'react';
import { ExternalLink, Loader2, Save } from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import {
    LASTMOD_STRATEGIES,
    SITEMAP_SEGMENTS,
    createDefaultSitemapConfig,
    normalizeSitemapConfig,
    type SitemapConfig,
    type SitemapSegment,
} from '@/lib/globalSeoConfig';

import type { PanelProps } from './types';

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

    useEffect(() => {
        if (sitemap) {
            setConfig(normalizeSitemapConfig(sitemap.config));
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
                    generated sitemap entirely.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {SITEMAP_SEGMENTS.map((seg) => {
                        const enabled = config.enabledSegments.includes(seg);
                        const count = sitemap?.counts[seg] ?? 0;
                        return (
                            <label
                                key={seg}
                                className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm cursor-pointer ${
                                    enabled
                                        ? 'border-[#C6E2C6] bg-[#F4FAF4]'
                                        : 'border-[#E2E6EA] bg-white'
                                }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={enabled}
                                    onChange={() => toggleSegment(seg)}
                                    disabled={!canManage}
                                />
                                <span className="font-medium text-[#1D1F26] flex-1">{seg}</span>
                                <span className="text-xs text-[#5A6A7E]">{count} URLs</span>
                            </label>
                        );
                    })}
                </div>
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#1D1F26]">Last-mod strategy</h3>
                <div className="flex flex-wrap gap-2">
                    {LASTMOD_STRATEGIES.map((strategy) => (
                        <button
                            key={strategy}
                            type="button"
                            onClick={() => setConfig((prev) => ({ ...prev, lastmodStrategy: strategy }))}
                            disabled={!canManage}
                            aria-pressed={config.lastmodStrategy === strategy}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                                config.lastmodStrategy === strategy
                                    ? 'bg-[#1D5394] text-white border-[#1D5394]'
                                    : 'bg-white text-[#1D5394] border-[#E2E6EA] hover:bg-[#F4F6F8]'
                            }`}
                        >
                            {strategy}
                        </button>
                    ))}
                </div>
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
