import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Save, RefreshCcw, Loader2 } from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import type { RobotsTxtConfig, RobotsUserAgentRule } from '@/lib/globalSeoConfig';
import { createDefaultRobotsTxtConfig, normalizeRobotsTxtConfig } from '@/lib/globalSeoConfig';
import PageSeoAiAssistant from '../PageSeoAiAssistant';
import PageSeoEditor from '../editors/PageSeoEditor';
import RobotsValidator from '../components/RobotsValidator';
import CanonicalPresetsEditor from '../components/CanonicalPresetsEditor';
import HreflangMatrixViewer from '../components/HreflangMatrixViewer';
import RedirectAuditPanel from '../components/RedirectAuditPanel';
import HttpStatusAuditPanel from '../components/HttpStatusAuditPanel';
import StructuredDataValidatorPanel from '../components/StructuredDataValidatorPanel';
import SslAuditPanel from '../components/SslAuditPanel';
import PageSpeedLivePanel from '../components/PageSpeedLivePanel';
import type { PanelProps } from './types';

export default function TechnicalSeoPanel({
    canManage,
    locale,
    robots: robotsFromProps,
    refreshAll,
    setStatusMessage,
    setErrorMessage,
}: PanelProps) {
    const [config, setConfig] = useState<RobotsTxtConfig>(() =>
        robotsFromProps
            ? normalizeRobotsTxtConfig(robotsFromProps.config)
            : createDefaultRobotsTxtConfig()
    );
    const [preview, setPreview] = useState(robotsFromProps?.preview ?? '');
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (robotsFromProps) {
            setConfig(normalizeRobotsTxtConfig(robotsFromProps.config));
            setPreview(robotsFromProps.preview ?? '');
        }
    }, [robotsFromProps]);

    const reloadPreview = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminApi.getRobotsTxtConfig();
            if (res.success && res.data) {
                setConfig(normalizeRobotsTxtConfig(res.data.config));
                setPreview(res.data.preview ?? '');
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Failed to reload robots.txt');
        } finally {
            setLoading(false);
        }
    }, [setErrorMessage]);

    const addRule = () => {
        setConfig((prev) => ({
            ...prev,
            rules: [...prev.rules, { userAgent: '*', allow: [], disallow: [], crawlDelay: null }],
        }));
    };

    const removeRule = (idx: number) => {
        setConfig((prev) => ({
            ...prev,
            rules: prev.rules.filter((_, i) => i !== idx),
        }));
    };

    const updateRule = (idx: number, patch: Partial<RobotsUserAgentRule>) => {
        setConfig((prev) => ({
            ...prev,
            rules: prev.rules.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
        }));
    };

    const handleSave = async () => {
        if (!canManage) return;
        setSaving(true);
        try {
            const res = await adminApi.updateRobotsTxtConfig(config);
            if (res.success && res.data) {
                setConfig(normalizeRobotsTxtConfig(res.data.config));
                setPreview(res.data.preview ?? '');
                setStatusMessage('robots.txt configuration saved');
                await refreshAll();
            } else {
                setErrorMessage(res.error ?? 'Failed to save robots.txt');
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Failed to save robots.txt');
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        'w-full rounded-md border border-[#E2E6EA] bg-white px-3 py-2 text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none disabled:bg-[#F4F6F8]';

    return (
        <div className="space-y-6">
            <PageSeoAiAssistant
                canManage={canManage}
                locale={locale}
                title="AI SEO Assistant — szybka korekta strony"
                description="Wybierz stronę, wygeneruj draft z AI (title, meta description, JSON-LD) i zapisz bez opuszczania zakładki Technical SEO."
                onStatus={setStatusMessage}
                onError={setErrorMessage}
            />

            <div className="space-y-3">
                <p className="text-sm text-[#5A6A7E]">
                    Edit title tag, meta description, canonical URL, and focus keywords per page and
                    locale. Blank fields keep each page&apos;s hardcoded defaults. Uses the same DB
                    overrides as <strong>Basic On-Page</strong>.
                </p>
                <PageSeoEditor
                    locale={locale}
                    canManage={canManage}
                    sections={['technical-manual']}
                    onStatus={setStatusMessage}
                    onError={setErrorMessage}
                />
            </div>

            {/* ─── Robots.txt Editor ──────────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#1D1F26]">robots.txt rules</h3>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void reloadPreview()}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E2E6EA] bg-white px-2 py-1 text-xs hover:bg-[#F4F6F8]"
                            disabled={loading}
                        >
                            {loading ? (
                                <Loader2 className="w-3 h-3 animate-spin" aria-hidden />
                            ) : (
                                <RefreshCcw className="w-3 h-3" aria-hidden />
                            )}{' '}
                            Reload
                        </button>
                        <button
                            type="button"
                            onClick={addRule}
                            disabled={!canManage}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E2E6EA] bg-white px-2 py-1 text-xs hover:bg-[#F4F6F8] disabled:opacity-50"
                        >
                            <Plus className="w-3 h-3" aria-hidden /> Add rule
                        </button>
                    </div>
                </div>
                <div className="space-y-3">
                    {config.rules.map((rule, idx) => (
                        <div
                            key={idx}
                            className="rounded-md border border-[#E2E6EA] bg-[#F9FAFB] p-3 space-y-2"
                        >
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={rule.userAgent}
                                    onChange={(e) => updateRule(idx, { userAgent: e.target.value })}
                                    className={`${inputClass} max-w-xs`}
                                    disabled={!canManage}
                                    placeholder="User-agent (e.g. *)"
                                />
                                <input
                                    type="number"
                                    min={0}
                                    max={86_400}
                                    value={rule.crawlDelay ?? ''}
                                    onChange={(e) =>
                                        updateRule(idx, {
                                            crawlDelay:
                                                e.target.value === ''
                                                    ? null
                                                    : Number(e.target.value),
                                        })
                                    }
                                    className={`${inputClass} max-w-[10rem]`}
                                    disabled={!canManage}
                                    placeholder="Crawl-delay (sec)"
                                />
                                <div className="flex-1" />
                                {config.rules.length > 1 ? (
                                    <button
                                        type="button"
                                        onClick={() => removeRule(idx)}
                                        disabled={!canManage}
                                        className="text-[#A91F1F] hover:bg-[#FDF4F4] rounded p-1"
                                        aria-label="Remove rule"
                                    >
                                        <Trash2 className="w-4 h-4" aria-hidden />
                                    </button>
                                ) : null}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                <label className="flex flex-col gap-1 text-xs">
                                    <span className="font-semibold text-[#5A6A7E]">
                                        Allow (one per line)
                                    </span>
                                    <textarea
                                        rows={3}
                                        value={rule.allow.join('\n')}
                                        onChange={(e) =>
                                            updateRule(idx, {
                                                allow: e.target.value
                                                    .split('\n')
                                                    .map((s) => s.trim())
                                                    .filter(Boolean),
                                            })
                                        }
                                        className={`${inputClass} font-mono`}
                                        disabled={!canManage}
                                    />
                                </label>
                                <label className="flex flex-col gap-1 text-xs">
                                    <span className="font-semibold text-[#5A6A7E]">
                                        Disallow (one per line)
                                    </span>
                                    <textarea
                                        rows={3}
                                        value={rule.disallow.join('\n')}
                                        onChange={(e) =>
                                            updateRule(idx, {
                                                disallow: e.target.value
                                                    .split('\n')
                                                    .map((s) => s.trim())
                                                    .filter(Boolean),
                                            })
                                        }
                                        className={`${inputClass} font-mono`}
                                        disabled={!canManage}
                                    />
                                </label>
                            </div>
                        </div>
                    ))}
                </div>

                <label className="flex flex-col gap-1 text-xs">
                    <span className="font-semibold text-[#5A6A7E]">
                        Sitemaps (one URL per line)
                    </span>
                    <textarea
                        rows={2}
                        value={config.sitemaps.join('\n')}
                        onChange={(e) =>
                            setConfig((prev) => ({
                                ...prev,
                                sitemaps: e.target.value
                                    .split('\n')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                            }))
                        }
                        className={`${inputClass} font-mono`}
                        disabled={!canManage}
                        placeholder="https://advanced.com.pl/sitemap.xml"
                    />
                </label>

                <label className="flex flex-col gap-1 text-xs">
                    <span className="font-semibold text-[#5A6A7E]">Host (optional)</span>
                    <input
                        type="text"
                        value={config.host}
                        onChange={(e) => setConfig((prev) => ({ ...prev, host: e.target.value }))}
                        className={inputClass}
                        disabled={!canManage}
                        placeholder="advanced.com.pl"
                    />
                </label>

                <label className="flex flex-col gap-1 text-xs">
                    <span className="font-semibold text-[#5A6A7E]">
                        Custom body (appended verbatim)
                    </span>
                    <textarea
                        rows={3}
                        value={config.customBody}
                        onChange={(e) =>
                            setConfig((prev) => ({ ...prev, customBody: e.target.value }))
                        }
                        className={`${inputClass} font-mono`}
                        disabled={!canManage}
                    />
                </label>

                <div className="flex justify-end gap-2">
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
                        Save robots.txt
                    </button>
                </div>
            </div>

            {/* ─── Robots.txt Preview ─────────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-[#F9FAFB] p-4">
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">
                    Rendered robots.txt preview
                </h3>
                <pre className="text-xs font-mono whitespace-pre-wrap bg-white p-3 rounded border border-[#E2E6EA] max-h-80 overflow-auto">
                    {preview || '(robots.txt will be generated from the rules above)'}
                </pre>
            </div>

            {/* ─── Robots.txt Validator & URL Tester ──────────────────────────── */}
            <RobotsValidator config={config} />

            {/* ─── Canonical URL Presets ───────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <CanonicalPresetsEditor />
            </div>

            {/* ─── HTTP Status Audit ──────────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <HttpStatusAuditPanel onError={setErrorMessage} />
            </div>

            {/* ─── Hreflang Matrix Validator ───────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <HreflangMatrixViewer onError={setErrorMessage} />
            </div>

            {/* ─── PageSpeed Insights — Live ───────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <PageSpeedLivePanel onError={setErrorMessage} />
            </div>

            {/* ─── Structured-Data Validator ───────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <StructuredDataValidatorPanel onError={setErrorMessage} />
            </div>

            {/* ─── Redirect Manager ───────────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <RedirectAuditPanel onError={setErrorMessage} />
            </div>

            {/* ─── SSL Certificate & HSTS ─────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <SslAuditPanel onError={setErrorMessage} />
            </div>

            {/* ─── HTTPS & Canonical Status ───────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">
                    Canonical & HTTPS status
                </h3>
                <ul className="text-sm text-[#5A6A7E] space-y-1">
                    <li>
                        HTTPS:{' '}
                        <span className="text-[#1D5A1D] font-semibold">
                            Enforced by Vercel for every deployment.
                        </span>
                    </li>
                    <li>
                        Canonical tags: Generated automatically by{' '}
                        <span className="font-mono">generatePageMetadata()</span>; override per page
                        in <strong>Basic On-Page</strong> or <strong>Technical SEO</strong> (manual
                        overrides above).
                    </li>
                    <li>
                        Page speed: Use the{' '}
                        <a
                            className="text-[#1D5394] hover:underline"
                            href="https://pagespeed.web.dev/"
                            target="_blank"
                            rel="noreferrer"
                        >
                            Google PageSpeed Insights
                        </a>{' '}
                        to run per-page tests, or use the live panel above.
                    </li>
                </ul>
            </div>
        </div>
    );
}
