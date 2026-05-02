import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Save, Trash2, RefreshCcw, Sparkles } from 'lucide-react';

import SeoScorePanel from '@/components/admin/news-editor/SeoScorePanel';
import { logger } from '@/lib/client-logger';
import { adminApi } from '@/services/adminApi';
import {
    META_ROBOTS_OPTIONS,
    PAGE_SEO_KEYS,
    TWITTER_CARD_OPTIONS,
    createEmptyPageSeoOverride,
    normalizePageSeoOverride,
    parsePageSchemaMarkup,
    type PageSeoKey,
    type PageSeoLocale,
    type PageSeoOverride,
} from '@/lib/pageSeoOverrides';

import { buildPageSeoOverrideBreakdown, generatePageSeoWithAi } from '../pageSeoAiHelpers';

export type PageSeoEditorSection =
    | 'basic'
    /** Title, meta description, canonical, focus keywords — no H1 (Technical SEO panel). */
    | 'technical-manual'
    | 'indexing'
    | 'social'
    | 'schema'
    | 'content'
    | 'all';

export interface PageSeoEditorProps {
    locale: PageSeoLocale;
    canManage: boolean;
    sections?: readonly PageSeoEditorSection[];
    initialPageKey?: PageSeoKey;
    onStatus?: (message: string | null) => void;
    onError?: (message: string | null) => void;
}

const DEFAULT_SECTIONS: readonly PageSeoEditorSection[] = ['all'];

export default function PageSeoEditor({
    locale,
    canManage,
    sections = DEFAULT_SECTIONS,
    initialPageKey,
    onStatus,
    onError,
}: PageSeoEditorProps) {
    const showAll = sections.includes('all');
    const show = useCallback(
        (section: PageSeoEditorSection) => showAll || sections.includes(section),
        [sections, showAll]
    );

    const [pageKey, setPageKey] = useState<PageSeoKey>(initialPageKey ?? PAGE_SEO_KEYS[0]);
    const [draft, setDraft] = useState<PageSeoOverride>(() =>
        createEmptyPageSeoOverride(pageKey, locale)
    );
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [aiBusy, setAiBusy] = useState(false);
    const [schemaError, setSchemaError] = useState<string | null>(null);

    const setStatus = useCallback(
        (msg: string | null) => {
            onStatus?.(msg);
        },
        [onStatus]
    );
    const setError = useCallback(
        (msg: string | null) => {
            onError?.(msg);
        },
        [onError]
    );

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await adminApi.getPageSeoOverride(pageKey, locale);
            if (res.success && res.data) {
                const match = res.data.overrides.find((o) => o.locale === locale);
                setDraft(
                    match
                        ? normalizePageSeoOverride(match, { pageKey, locale })
                        : createEmptyPageSeoOverride(pageKey, locale)
                );
            } else {
                setDraft(createEmptyPageSeoOverride(pageKey, locale));
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load page override');
        } finally {
            setLoading(false);
        }
    }, [pageKey, locale, setError]);

    useEffect(() => {
        void load();
    }, [load]);

    const handleChange = useCallback(
        <K extends keyof PageSeoOverride>(field: K, value: PageSeoOverride[K]) => {
            setDraft((prev) => ({ ...prev, [field]: value }));
        },
        []
    );

    const handleSchemaChange = useCallback((raw: string) => {
        setDraft((prev) => ({ ...prev, schemaMarkup: raw }));
        if (!raw.trim()) {
            setSchemaError(null);
            return;
        }
        try {
            JSON.parse(raw);
            setSchemaError(null);
        } catch (err) {
            setSchemaError(err instanceof Error ? err.message : 'Invalid JSON');
        }
    }, []);

    const handleSave = useCallback(async () => {
        if (!canManage) return;
        if (schemaError) {
            setError(`Schema JSON is invalid: ${schemaError}`);
            return;
        }
        setSaving(true);
        setError(null);
        try {
            const res = await adminApi.updatePageSeoOverride(pageKey, [
                { ...draft, pageKey, locale },
            ]);
            if (res.success) {
                setStatus(`Saved SEO override for ${pageKey} (${locale})`);
                if (res.data) {
                    const match = res.data.overrides.find((o) => o.locale === locale);
                    if (match) setDraft(normalizePageSeoOverride(match, { pageKey, locale }));
                }
            } else {
                setError(res.error ?? 'Failed to save override');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save override');
        } finally {
            setSaving(false);
        }
    }, [canManage, schemaError, pageKey, locale, draft, setStatus, setError]);

    const handleDelete = useCallback(async () => {
        if (!canManage) return;
        if (typeof window !== 'undefined') {
            const ok = window.confirm(
                `Remove the ${locale.toUpperCase()} SEO override for "${pageKey}"? Hardcoded fallbacks will be used.`
            );
            if (!ok) return;
        }
        setDeleting(true);
        setError(null);
        try {
            const res = await adminApi.deletePageSeoOverride(pageKey, locale);
            if (res.success) {
                setStatus(`Removed override for ${pageKey} (${locale})`);
                setDraft(createEmptyPageSeoOverride(pageKey, locale));
            } else {
                setError(res.error ?? 'Failed to remove override');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to remove override');
        } finally {
            setDeleting(false);
        }
    }, [canManage, pageKey, locale, setStatus, setError]);

    const breakdown = useMemo(() => buildPageSeoOverrideBreakdown(draft), [draft]);
    const score = breakdown.overall;
    const titleLen = draft.titleTag.length;
    const descLen = draft.metaDescription.length;
    const schemaParsed = useMemo(
        () => parsePageSchemaMarkup(draft.schemaMarkup),
        [draft.schemaMarkup]
    );

    /**
     * Generates first-draft SEO copy (title / meta description / focus
     * keywords) for the current `pageKey` + `locale` by reusing the
     * existing local-SEO AI endpoint (`POST /api/ai/local-seo-assist`,
     * `mode: 'generate'`) — the same proven pipeline that powers the
     * `/cennik` PriceListSeoConfig "Generuj z AI" action.
     *
     * The response is mapped back into the in-memory draft only — the
     * admin still has to click "Save override" to persist it. Schema
     * markup and hreflang overrides are merged only when the AI returns
     * them and the current draft values are empty, so any hand-tuned
     * JSON is never silently overwritten.
     */
    const handleGenerateWithAi = useCallback(async () => {
        if (!canManage) return;
        setAiBusy(true);
        setError(null);
        setStatus(`Generating SEO with AI for ${pageKey} (${locale})…`);
        try {
            const { patch } = await generatePageSeoWithAi({
                pageKey,
                locale,
                current: draft,
            });
            setDraft((prev) => ({ ...prev, ...patch }));
            setStatus(
                `AI draft applied for ${pageKey} (${locale}). Review and click Save override to persist.`
            );
        } catch (err) {
            logger.error('AI generation failed for page SEO override', {
                err,
                pageKey,
                locale,
            });
            setError(err instanceof Error ? err.message : 'AI generation failed');
            setStatus(null);
        } finally {
            setAiBusy(false);
        }
    }, [canManage, pageKey, locale, draft, setStatus, setError]);

    const inputClass =
        'w-full rounded-md border border-[#E2E6EA] bg-white px-3 py-2 text-sm text-[#1D1F26] focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none disabled:bg-[#F4F6F8]';

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-[#5A6A7E]">Page</span>
                    <select
                        value={pageKey}
                        onChange={(e) => setPageKey(e.target.value as PageSeoKey)}
                        className={`${inputClass} min-w-[16rem]`}
                    >
                        {PAGE_SEO_KEYS.map((k) => (
                            <option key={k} value={k}>
                                {k}
                            </option>
                        ))}
                    </select>
                </label>
                <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-[#5A6A7E]">Locale</span>
                    <div className="rounded-md border border-[#E2E6EA] bg-[#F4F6F8] px-3 py-2 text-sm font-semibold uppercase text-[#1D5394]">
                        {locale}
                    </div>
                </div>
                <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-[#5A6A7E]">Override score</span>
                    <div
                        className={`rounded-md border px-3 py-2 text-sm font-semibold ${
                            score >= 80
                                ? 'border-[#C6E2C6] bg-[#E8F3E8] text-[#1D5A1D]'
                                : score >= 60
                                  ? 'border-[#F3DFB1] bg-[#FFF9EF] text-[#7A5100]'
                                  : 'border-[#F0C2C2] bg-[#FDF4F4] text-[#7A1515]'
                        }`}
                    >
                        {score}/100
                    </div>
                </div>
                <div className="flex-1" />
                <button
                    type="button"
                    onClick={() => void handleGenerateWithAi()}
                    disabled={!canManage || aiBusy || saving || loading}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#CFE0F5] bg-[#EAF1FB] px-3 py-1.5 text-sm font-medium text-[#1D5394] hover:bg-[#DAE7F5] disabled:opacity-50"
                    aria-label={`Generate SEO content with AI for ${pageKey} (${locale})`}
                    title="Generate title, description, keywords and schema with AI"
                >
                    {aiBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    ) : (
                        <Sparkles className="w-4 h-4" aria-hidden />
                    )}
                    {aiBusy ? 'Generuję z AI…' : 'Generuj z AI'}
                </button>
                <button
                    type="button"
                    onClick={() => void load()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm hover:bg-[#F4F6F8]"
                    disabled={loading}
                >
                    <RefreshCcw className="w-4 h-4" aria-hidden /> Reload
                </button>
                <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={!canManage || saving || loading}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1D5394] px-3 py-1.5 text-sm text-white hover:bg-[#174173] disabled:opacity-50"
                >
                    {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    ) : (
                        <Save className="w-4 h-4" aria-hidden />
                    )}
                    Save override
                </button>
                <button
                    type="button"
                    onClick={() => void handleDelete()}
                    disabled={!canManage || deleting || loading}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#F0C2C2] bg-white px-3 py-1.5 text-sm text-[#A91F1F] hover:bg-[#FDF4F4] disabled:opacity-50"
                >
                    <Trash2 className="w-4 h-4" aria-hidden /> Remove
                </button>
            </div>

            {loading ? (
                <div className="flex items-center gap-2 text-sm text-[#5A6A7E]">
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> Loading override…
                </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
                <div className="order-2 lg:order-1 text-xs text-[#5A6A7E] space-y-2">
                    <p className="font-medium text-[#1D1F26]">Jak działa miernik SEO?</p>
                    <p>
                        Każdy element (title, meta description, canonical, Open Graph, słowa
                        kluczowe, JSON-LD) ma ustaloną wagę. Suma 100 pkt odpowiada rekomendacjom
                        Google &amp; schema.org. Przycisk <span className="font-semibold">Generuj z AI</span>{' '}
                        wypełnia brakujące pola propozycjami w wybranym języku — zachowane
                        wartości ręczne nie są nadpisywane.
                    </p>
                </div>
                <div className="order-1 lg:order-2">
                    <SeoScorePanel score={breakdown} />
                </div>
            </div>

            {show('basic') ? (
                <fieldset className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                    <legend className="px-2 text-sm font-semibold text-[#1D1F26]">
                        Basic On-Page
                    </legend>
                    <Field
                        label="Title tag"
                        hint={`${titleLen}/60 characters recommended`}
                        tone={titleLen > 0 && titleLen <= 60 ? 'good' : titleLen === 0 ? 'muted' : 'warn'}
                    >
                        <input
                            type="text"
                            value={draft.titleTag}
                            onChange={(e) => handleChange('titleTag', e.target.value)}
                            disabled={!canManage}
                            maxLength={200}
                            className={inputClass}
                            placeholder="e.g. Advanced Medical Clinic – Kraków"
                        />
                    </Field>
                    <Field
                        label="Meta description"
                        hint={`${descLen}/160 characters recommended`}
                        tone={
                            descLen >= 120 && descLen <= 160
                                ? 'good'
                                : descLen === 0
                                  ? 'muted'
                                  : 'warn'
                        }
                    >
                        <textarea
                            rows={3}
                            value={draft.metaDescription}
                            onChange={(e) => handleChange('metaDescription', e.target.value)}
                            disabled={!canManage}
                            maxLength={400}
                            className={inputClass}
                            placeholder="120–160 characters summarising what the page offers."
                        />
                    </Field>
                    <Field label="H1 override" hint="Leave blank to use the page's default H1">
                        <input
                            type="text"
                            value={draft.h1Override}
                            onChange={(e) => handleChange('h1Override', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Canonical URL">
                        <input
                            type="url"
                            value={draft.canonicalUrl}
                            onChange={(e) => handleChange('canonicalUrl', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                            placeholder="https://advanced.com.pl/..."
                        />
                    </Field>
                </fieldset>
            ) : null}

            {show('technical-manual') ? (
                <fieldset className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                    <legend className="px-2 text-sm font-semibold text-[#1D1F26]">
                        Manual — title, meta, canonical & keywords
                    </legend>
                    <Field
                        label="Title tag"
                        hint={`${titleLen}/60 characters recommended`}
                        tone={
                            titleLen > 0 && titleLen <= 60 ? 'good' : titleLen === 0 ? 'muted' : 'warn'
                        }
                    >
                        <input
                            type="text"
                            value={draft.titleTag}
                            onChange={(e) => handleChange('titleTag', e.target.value)}
                            disabled={!canManage}
                            maxLength={200}
                            className={inputClass}
                            placeholder="e.g. Advanced Medical Clinic – Kraków"
                        />
                    </Field>
                    <Field
                        label="Meta description"
                        hint={`${descLen}/160 characters recommended`}
                        tone={
                            descLen >= 120 && descLen <= 160
                                ? 'good'
                                : descLen === 0
                                  ? 'muted'
                                  : 'warn'
                        }
                    >
                        <textarea
                            rows={3}
                            value={draft.metaDescription}
                            onChange={(e) => handleChange('metaDescription', e.target.value)}
                            disabled={!canManage}
                            maxLength={400}
                            className={inputClass}
                            placeholder="120–160 characters summarising what the page offers."
                        />
                    </Field>
                    <Field label="Canonical URL">
                        <input
                            type="url"
                            value={draft.canonicalUrl}
                            onChange={(e) => handleChange('canonicalUrl', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                            placeholder="https://advanced.com.pl/..."
                        />
                    </Field>
                    <Field
                        label="Focus keywords"
                        hint="Comma-separated; kept natural — avoid stuffing."
                    >
                        <input
                            type="text"
                            value={draft.focusKeywords}
                            onChange={(e) => handleChange('focusKeywords', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                            placeholder="medycyna estetyczna, chirurgia plastyczna, Kraków"
                        />
                    </Field>
                </fieldset>
            ) : null}

            {show('content') ? (
                <fieldset className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                    <legend className="px-2 text-sm font-semibold text-[#1D1F26]">
                        Content SEO
                    </legend>
                    <Field
                        label="Focus keywords"
                        hint="Comma-separated; kept natural — avoid stuffing."
                    >
                        <input
                            type="text"
                            value={draft.focusKeywords}
                            onChange={(e) => handleChange('focusKeywords', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                            placeholder="medycyna estetyczna, chirurgia plastyczna, Kraków"
                        />
                    </Field>
                </fieldset>
            ) : null}

            {show('indexing') ? (
                <fieldset className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                    <legend className="px-2 text-sm font-semibold text-[#1D1F26]">
                        Indexing & Visibility
                    </legend>
                    <Field label="Meta robots">
                        <select
                            value={draft.metaRobots || ''}
                            onChange={(e) => handleChange('metaRobots', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        >
                            <option value="">— use default —</option>
                            {META_ROBOTS_OPTIONS.map((o) => (
                                <option key={o} value={o}>
                                    {o}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <label className="flex items-center gap-2 text-sm text-[#1D1F26]">
                        <input
                            type="checkbox"
                            checked={draft.noindex}
                            onChange={(e) => handleChange('noindex', e.target.checked)}
                            disabled={!canManage}
                        />
                        Force noindex (hides the page from search engines)
                    </label>
                    <label className="flex items-center gap-2 text-sm text-[#1D1F26]">
                        <input
                            type="checkbox"
                            checked={draft.breadcrumbsEnabled}
                            onChange={(e) => handleChange('breadcrumbsEnabled', e.target.checked)}
                            disabled={!canManage}
                        />
                        Render breadcrumbs (BreadcrumbList schema + UI)
                    </label>
                    <Field
                        label="Hreflang overrides (JSON)"
                        hint='Optional. Example: {"pl":"https://…","en":"https://…","x-default":"https://…"}'
                    >
                        <textarea
                            rows={3}
                            value={draft.hreflangOverrides}
                            onChange={(e) => handleChange('hreflangOverrides', e.target.value)}
                            disabled={!canManage}
                            className={`${inputClass} font-mono text-xs`}
                        />
                    </Field>
                </fieldset>
            ) : null}

            {show('social') ? (
                <fieldset className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                    <legend className="px-2 text-sm font-semibold text-[#1D1F26]">
                        Open Graph & Twitter
                    </legend>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Field label="OG title">
                            <input
                                type="text"
                                value={draft.ogTitle}
                                onChange={(e) => handleChange('ogTitle', e.target.value)}
                                disabled={!canManage}
                                className={inputClass}
                            />
                        </Field>
                        <Field label="OG image URL">
                            <input
                                type="url"
                                value={draft.ogImageUrl}
                                onChange={(e) => handleChange('ogImageUrl', e.target.value)}
                                disabled={!canManage}
                                className={inputClass}
                                placeholder="https://…/og-image.jpg"
                            />
                        </Field>
                    </div>
                    <Field label="OG description">
                        <textarea
                            rows={2}
                            value={draft.ogDescription}
                            onChange={(e) => handleChange('ogDescription', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </Field>
                    <Field label="OG image alt text">
                        <input
                            type="text"
                            value={draft.ogImageAlt}
                            onChange={(e) => handleChange('ogImageAlt', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </Field>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Field label="Twitter card type">
                            <select
                                value={draft.twitterCard || ''}
                                onChange={(e) => handleChange('twitterCard', e.target.value)}
                                disabled={!canManage}
                                className={inputClass}
                            >
                                <option value="">— use default —</option>
                                {TWITTER_CARD_OPTIONS.map((o) => (
                                    <option key={o} value={o}>
                                        {o}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Twitter title">
                            <input
                                type="text"
                                value={draft.twitterTitle}
                                onChange={(e) => handleChange('twitterTitle', e.target.value)}
                                disabled={!canManage}
                                className={inputClass}
                            />
                        </Field>
                    </div>
                    <Field label="Twitter description">
                        <textarea
                            rows={2}
                            value={draft.twitterDescription}
                            onChange={(e) => handleChange('twitterDescription', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </Field>

                    <SocialPreviews
                        title={draft.ogTitle || draft.titleTag}
                        description={draft.ogDescription || draft.metaDescription}
                        image={draft.ogImageUrl}
                        url={draft.canonicalUrl}
                        twitterCard={draft.twitterCard}
                        twitterTitle={draft.twitterTitle || draft.titleTag}
                        twitterDescription={draft.twitterDescription || draft.metaDescription}
                    />
                </fieldset>
            ) : null}

            {show('schema') ? (
                <fieldset className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                    <legend className="px-2 text-sm font-semibold text-[#1D1F26]">
                        Structured data (JSON-LD)
                    </legend>
                    <Field
                        label="Page schema markup"
                        hint={
                            schemaError
                                ? `Invalid JSON: ${schemaError}`
                                : schemaParsed
                                  ? 'Parsed successfully. Will be injected alongside defaults.'
                                  : 'Optional. Leave blank to use page defaults.'
                        }
                        tone={schemaError ? 'warn' : schemaParsed ? 'good' : 'muted'}
                    >
                        <textarea
                            rows={10}
                            value={draft.schemaMarkup}
                            onChange={(e) => handleSchemaChange(e.target.value)}
                            disabled={!canManage}
                            className={`${inputClass} font-mono text-xs`}
                            placeholder='{"@context":"https://schema.org","@type":"MedicalWebPage",…}'
                        />
                    </Field>
                </fieldset>
            ) : null}

            <SerpPreview
                title={draft.titleTag || '(no title override)'}
                description={draft.metaDescription || '(no description override)'}
                url={
                    draft.canonicalUrl ||
                    `https://advanced.com.pl/${locale === 'pl' ? '' : locale + '/'}${
                        pageKey === 'home' ? '' : pageKey
                    }`
                }
            />
        </div>
    );
}

interface FieldProps {
    label: string;
    hint?: string;
    tone?: 'good' | 'warn' | 'muted';
    children: React.ReactNode;
}

function Field({ label, hint, tone = 'muted', children }: FieldProps) {
    const toneClass =
        tone === 'good'
            ? 'text-[#1D5A1D]'
            : tone === 'warn'
              ? 'text-[#A91F1F]'
              : 'text-[#5A6A7E]';
    return (
        <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#1D1F26]">{label}</span>
            {children}
            {hint ? <span className={`text-xs ${toneClass}`}>{hint}</span> : null}
        </label>
    );
}

function SerpPreview({
    title,
    description,
    url,
}: {
    title: string;
    description: string;
    url: string;
}) {
    return (
        <div className="rounded-lg border border-[#E2E6EA] bg-[#F9FAFB] p-4">
            <div className="text-xs font-semibold uppercase text-[#5A6A7E] mb-2">
                Google SERP preview
            </div>
            <div className="max-w-xl">
                <div className="text-xs text-[#1D5A1D] truncate">{url}</div>
                <div className="text-[#1D5394] text-lg leading-tight truncate">{title}</div>
                <div className="text-sm text-[#5A6A7E] line-clamp-2">{description}</div>
            </div>
        </div>
    );
}

function SocialPreviews({
    title,
    description,
    image,
    url,
    twitterCard,
    twitterTitle,
    twitterDescription,
}: {
    title: string;
    description: string;
    image: string;
    url: string;
    twitterCard: string;
    twitterTitle: string;
    twitterDescription: string;
}) {
    const host = (() => {
        try {
            return new URL(url).host;
        } catch {
            return 'advanced.com.pl';
        }
    })();
    const largeCard = twitterCard === 'summary_large_image';
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[#E2E6EA] bg-white overflow-hidden">
                <div className="text-xs font-semibold uppercase text-[#5A6A7E] px-3 py-2 border-b border-[#E2E6EA]">
                    Facebook / OpenGraph
                </div>
                {image ? (
                    <div
                        className="aspect-[1.91/1] bg-cover bg-center bg-[#F4F6F8]"
                        style={{ backgroundImage: `url(${image})` }}
                        aria-hidden
                    />
                ) : (
                    <div className="aspect-[1.91/1] bg-[#F4F6F8] flex items-center justify-center text-xs text-[#8FA0B4]">
                        No OG image set
                    </div>
                )}
                <div className="p-3">
                    <div className="text-[10px] uppercase text-[#8FA0B4]">{host}</div>
                    <div className="text-sm font-semibold text-[#1D1F26] truncate">{title}</div>
                    <div className="text-xs text-[#5A6A7E] line-clamp-2">{description}</div>
                </div>
            </div>
            <div className="rounded-lg border border-[#E2E6EA] bg-white overflow-hidden">
                <div className="text-xs font-semibold uppercase text-[#5A6A7E] px-3 py-2 border-b border-[#E2E6EA]">
                    Twitter / X card ({twitterCard || 'summary'})
                </div>
                {image && largeCard ? (
                    <div
                        className="aspect-[1.91/1] bg-cover bg-center bg-[#F4F6F8]"
                        style={{ backgroundImage: `url(${image})` }}
                        aria-hidden
                    />
                ) : null}
                <div className="p-3">
                    <div className="text-sm font-semibold text-[#1D1F26] truncate">
                        {twitterTitle || title}
                    </div>
                    <div className="text-xs text-[#5A6A7E] line-clamp-2">
                        {twitterDescription || description}
                    </div>
                    <div className="text-[10px] uppercase text-[#8FA0B4] mt-1">{host}</div>
                </div>
            </div>
        </div>
    );
}
