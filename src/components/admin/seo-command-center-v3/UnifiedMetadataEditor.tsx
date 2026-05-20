/**
 * Unified Metadata Editor
 * 
 * Full CRUD editor for SEO metadata overrides. Wired to
 * /api/admin/seo-command-center-v3/overrides.
 * 
 * @component
 * @version 3.0.0
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import {
    Globe,
    MapPin,
    Code2,
    Languages,
    Settings,
    Save,
    RotateCcw,
    Share2,
    CheckCircle,
    AlertCircle,
    Sparkles,
} from 'lucide-react';

function cn(...classes: (string | boolean | undefined | null)[]) {
    return classes.filter(Boolean).join(' ');
}

import type {
    UnifiedSeoOverride,
    SupportedLocale,
    PageReference,
} from '@/features/seo/types/seoCommandCenter';

interface UnifiedMetadataEditorProps {
    page: PageReference;
    locale: SupportedLocale;
    initialData?: UnifiedSeoOverride;
    onSave: (data: UnifiedSeoOverride) => Promise<void>;
    onReset: () => void;
    canManage: boolean;
    availableLocales: SupportedLocale[];
    className?: string;
}

type MetadataTab = 'core' | 'social' | 'local' | 'schema' | 'hreflang' | 'settings';

const META_ROBOTS_OPTIONS = [
    { value: 'index, follow', label: 'Index, Follow' },
    { value: 'index, nofollow', label: 'Index, No Follow' },
    { value: 'noindex, follow', label: 'No Index, Follow' },
    { value: 'noindex, nofollow', label: 'No Index, No Follow' },
] as const;

const TWITTER_CARD_TYPES = [
    { value: 'summary', label: 'Summary' },
    { value: 'summary_large_image', label: 'Large Image' },
] as const;

function createEmptyOverride(pageKey: string, locale: SupportedLocale): UnifiedSeoOverride {
    return {
        pageKey,
        locale,
        core: { titleTag: '', metaDescription: '', metaKeywords: '', canonicalUrl: '', metaRobots: 'index, follow', h1Override: '', focusKeywords: [] },
        openGraph: { ogTitle: '', ogDescription: '', ogImageUrl: '', ogImageAlt: '', ogType: 'website', ogLocale: locale, ogSiteName: 'ART MEDICAL CENTER' },
        twitter: { twitterCard: 'summary_large_image', twitterTitle: '', twitterDescription: '', twitterImageUrl: '', twitterImageAlt: '' },
        schemaIds: [],
        customSchemas: [],
        hreflangOverrides: {},
        breadcrumbsEnabled: true,
        speakableEnabled: false,
        ampEnabled: false,
        aiGenerated: false,
        seoScore: 0,
        validationErrors: [],
        warnings: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
}

export default function UnifiedMetadataEditor({
    page,
    locale,
    onSave,
    onReset,
    canManage,
}: UnifiedMetadataEditorProps) {
    const [activeTab, setActiveTab] = useState<MetadataTab>('core');
    const [data, setData] = useState<UnifiedSeoOverride>(createEmptyOverride(page.key, locale));
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);
    const [aiGenerating, setAiGenerating] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [loading, setLoading] = useState(true);

    const fetchOverride = useCallback(async () => {
        setLoading(true);
        setFetchError(null);
        try {
            const res = await fetch(
                `/api/admin/seo-command-center-v3/overrides?pageKey=${page.key}&locale=${locale}`,
                { credentials: 'include' }
            );
            if (!res.ok) {
                const errText = res.status === 401 ? 'Session expired — please refresh.' : `Failed to load metadata (${res.status})`;
                setFetchError(errText);
                setData(createEmptyOverride(page.key, locale));
                return;
            }
            const json = await res.json();
            if (json.success && json.data) {
                setData({ ...createEmptyOverride(page.key, locale), ...json.data });
            } else {
                setData(createEmptyOverride(page.key, locale));
            }
        } catch {
            setFetchError('Network error loading metadata');
            setData(createEmptyOverride(page.key, locale));
        } finally {
            setLoading(false);
            setDirty(false);
            setSaveStatus('idle');
        }
    }, [page.key, locale]);

    useEffect(() => {
        void fetchOverride();
    }, [fetchOverride]);

    const updateCore = <K extends keyof UnifiedSeoOverride['core']>(field: K, value: UnifiedSeoOverride['core'][K]) => {
        setData((prev) => ({ ...prev, core: { ...prev.core, [field]: value } }));
        setDirty(true);
    };

    const updateOg = <K extends keyof UnifiedSeoOverride['openGraph']>(field: K, value: UnifiedSeoOverride['openGraph'][K]) => {
        setData((prev) => ({ ...prev, openGraph: { ...prev.openGraph, [field]: value } }));
        setDirty(true);
    };

    const updateTwitter = <K extends keyof UnifiedSeoOverride['twitter']>(field: K, value: UnifiedSeoOverride['twitter'][K]) => {
        setData((prev) => ({ ...prev, twitter: { ...prev.twitter, [field]: value } }));
        setDirty(true);
    };

    const updateGeo = <K extends keyof NonNullable<UnifiedSeoOverride['geographic']>>(
        field: K,
        value: NonNullable<UnifiedSeoOverride['geographic']>[K]
    ) => {
        setData((prev) => ({ ...prev, geographic: { ...prev.geographic, [field]: value } }));
        setDirty(true);
    };

    const updateGeoCoords = (axis: 'latitude' | 'longitude', value: number) => {
        setData((prev) => ({
            ...prev,
            geographic: {
                ...prev.geographic,
                geoLocation: {
                    latitude: prev.geographic?.geoLocation?.latitude ?? 0,
                    longitude: prev.geographic?.geoLocation?.longitude ?? 0,
                    [axis]: value,
                },
            },
        }));
        setDirty(true);
    };

    const updateLocalBiz = <K extends keyof NonNullable<UnifiedSeoOverride['localBusiness']>>(
        field: K,
        value: NonNullable<UnifiedSeoOverride['localBusiness']>[K]
    ) => {
        setData((prev) => ({ ...prev, localBusiness: { ...prev.localBusiness, [field]: value } as NonNullable<UnifiedSeoOverride['localBusiness']> }));
        setDirty(true);
    };

    const updateLocalBizAddress = (
        field: keyof NonNullable<NonNullable<UnifiedSeoOverride['localBusiness']>['address']>,
        value: string
    ) => {
        setData((prev) => ({
            ...prev,
            localBusiness: {
                ...prev.localBusiness,
                address: {
                    streetAddress: '',
                    addressLocality: '',
                    addressRegion: '',
                    postalCode: '',
                    addressCountry: '',
                    ...prev.localBusiness?.address,
                    [field]: value,
                },
            } as NonNullable<UnifiedSeoOverride['localBusiness']>,
        }));
        setDirty(true);
    };

    const updateHreflang = (loc: string, value: string) => {
        setData((prev) => ({
            ...prev,
            hreflangOverrides: {
                ...prev.hreflangOverrides,
                [loc]: value,
            },
        }));
        setDirty(true);
    };

    const handleSave = async () => {
        if (!canManage) return;
        setSaving(true);
        setSaveStatus('idle');
        try {
            await onSave({ ...data, pageKey: page.key, locale, updatedAt: new Date().toISOString() });
            setDirty(false);
            setSaveStatus('success');
            setTimeout(() => setSaveStatus('idle'), 3000);
        } catch {
            setSaveStatus('error');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = () => {
        onReset();
        void fetchOverride();
    };

    const handleAiGenerate = async () => {
        if (!canManage) return;
        setAiGenerating(true);
        try {
            const res = await fetch('/api/ai/local-seo-assist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'generate',
                    lang: locale,
                    context: {
                        entityType: 'patient_content',
                        entityName: page.label,
                        entitySlug: page.key,
                        locationName: 'Art Medical Center',
                        country: 'PL',
                    },
                    data: {
                        titleVariant: data.core.titleTag,
                        descriptionVariant: data.core.metaDescription,
                        contentVariant: data.core.focusKeywords?.join(', ') || '',
                        canonicalUrl: data.core.canonicalUrl,
                        isCanonical: true,
                        isPublished: !data.core.metaRobots?.includes('noindex'),
                    },
                }),
            });
            if (res.ok) {
                const json = await res.json();
                if (json.success && json.data?.generated) {
                    const gen = json.data.generated;
                    const keywords = gen.contentVariant?.split(',').map((k: string) => k.trim()).filter(Boolean) || [];

                    setData((prev) => ({
                        ...prev,
                        // Core SEO fields
                        core: {
                            ...prev.core,
                            titleTag: gen.titleVariant || prev.core.titleTag,
                            metaDescription: gen.descriptionVariant || prev.core.metaDescription,
                            focusKeywords: keywords,
                            // Derive canonical from page path if not set
                            canonicalUrl: prev.core.canonicalUrl || page.path,
                        },
                        // Open Graph (derive from core SEO)
                        openGraph: {
                            ...prev.openGraph,
                            ogTitle: gen.titleVariant || prev.openGraph.ogTitle || prev.core.titleTag,
                            ogDescription: gen.descriptionVariant || prev.openGraph.ogDescription || prev.core.metaDescription,
                            ogLocale: locale,
                        },
                        // Twitter (derive from OG)
                        twitter: {
                            ...prev.twitter,
                            twitterTitle: gen.titleVariant || prev.twitter.twitterTitle || prev.openGraph.ogTitle || prev.core.titleTag,
                            twitterDescription: gen.descriptionVariant || prev.twitter.twitterDescription || prev.openGraph.ogDescription || prev.core.metaDescription,
                        },
                        // AI-generated flag
                        aiGenerated: true,
                        // Schema markup reference (if AI generated schema)
                        schemaIds: gen.schemaMarkup ? [`ai-generated-${Date.now()}`] : prev.schemaIds,
                        // Hreflang overrides
                        hreflangOverrides: gen.hreflangOverrides || prev.hreflangOverrides,
                    }));
                    setDirty(true);
                }
            }
        } catch (err) {
            // Silently fail - AI generation is optional enhancement
            console.error('AI generation failed:', err);
        } finally {
            setAiGenerating(false);
        }
    };

    const tabs: { id: MetadataTab; label: string; icon: typeof Globe }[] = [
        { id: 'core', label: 'Core SEO', icon: Globe },
        { id: 'social', label: 'Social', icon: Share2 },
        { id: 'local', label: 'Local', icon: MapPin },
        { id: 'schema', label: 'Schema', icon: Code2 },
        { id: 'hreflang', label: 'Hreflang', icon: Languages },
        { id: 'settings', label: 'Settings', icon: Settings },
    ];

    if (loading) {
        return (
            <div className="space-y-4 p-6">
                <div className="h-8 w-1/3 bg-[#E2E6EA] rounded animate-pulse" />
                <div className="h-10 bg-[#E2E6EA] rounded animate-pulse" />
                <div className="h-24 bg-[#E2E6EA] rounded animate-pulse" />
                <div className="h-10 bg-[#E2E6EA] rounded animate-pulse" />
            </div>
        );
    }

    return (
        <div className="space-y-6 p-6">
            {fetchError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{fetchError}</span>
                    <button onClick={() => void fetchOverride()} className="ml-auto underline text-xs">Retry</button>
                </div>
            )}
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E6EA]">
                <div>
                    <h2 className="text-xl font-semibold text-[#2D202C]">{page.label}</h2>
                    <p className="text-sm text-[#5A6A7E]">{page.path} • {locale.toUpperCase()}</p>
                </div>
                {data.seoScore > 0 && (
                    <div className={cn(
                        'px-3 py-1 rounded-full text-xs font-medium',
                        data.seoScore >= 80 ? 'bg-emerald-100 text-emerald-700' :
                        data.seoScore >= 50 ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                    )}>
                        Score: {data.seoScore}/100
                    </div>
                )}
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-1 p-1 bg-[#F4F6F8] rounded-lg overflow-x-auto">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                                'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap',
                                activeTab === tab.id
                                    ? 'bg-white text-[#1D5394] shadow-sm'
                                    : 'text-[#5A6A7E] hover:text-[#1D1F26]'
                            )}
                        >
                            <Icon className="w-4 h-4" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Tab Content */}
            <div className="space-y-4">
                {activeTab === 'core' && (
                    <div className="rounded-xl border border-[#E2E6EA] bg-white p-6 space-y-5">
                        <FieldGroup label="Title Tag" count={data.core.titleTag.length} target="30-60 chars">
                            <input
                                type="text"
                                value={data.core.titleTag}
                                onChange={(e) => updateCore('titleTag', e.target.value)}
                                disabled={!canManage}
                                placeholder="Page title (appears in search results)"
                                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                            />
                        </FieldGroup>

                        <FieldGroup label="Meta Description" count={data.core.metaDescription.length} target="120-160 chars">
                            <textarea
                                value={data.core.metaDescription}
                                onChange={(e) => updateCore('metaDescription', e.target.value)}
                                disabled={!canManage}
                                placeholder="Brief description of the page"
                                rows={3}
                                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50 resize-y"
                            />
                        </FieldGroup>

                        <FieldGroup label="Canonical URL">
                            <input
                                type="url"
                                value={data.core.canonicalUrl}
                                onChange={(e) => updateCore('canonicalUrl', e.target.value)}
                                disabled={!canManage}
                                placeholder="https://artmedicalcenter.pl/..."
                                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                            />
                        </FieldGroup>

                        <FieldGroup label="H1 Override">
                            <input
                                type="text"
                                value={data.core.h1Override ?? ''}
                                onChange={(e) => updateCore('h1Override', e.target.value)}
                                disabled={!canManage}
                                placeholder="Leave empty to use page default"
                                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                            />
                        </FieldGroup>

                        <FieldGroup label="Focus Keywords">
                            <input
                                type="text"
                                value={data.core.focusKeywords.join(', ')}
                                onChange={(e) => updateCore('focusKeywords', e.target.value.split(',').map((k) => k.trim()).filter(Boolean))}
                                disabled={!canManage}
                                placeholder="keyword1, keyword2, keyword3"
                                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                            />
                        </FieldGroup>

                        <FieldGroup label="Meta Robots">
                            <select
                                value={data.core.metaRobots}
                                onChange={(e) => updateCore('metaRobots', e.target.value as UnifiedSeoOverride['core']['metaRobots'])}
                                disabled={!canManage}
                                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                            >
                                {META_ROBOTS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </FieldGroup>
                    </div>
                )}

                {activeTab === 'social' && (
                    <div className="space-y-6">
                        <div className="rounded-xl border border-[#E2E6EA] bg-white p-6 space-y-5">
                            <h3 className="text-base font-semibold text-[#2D202C]">Open Graph</h3>
                            <FieldGroup label="OG Title">
                                <input
                                    type="text"
                                    value={data.openGraph.ogTitle}
                                    onChange={(e) => updateOg('ogTitle', e.target.value)}
                                    disabled={!canManage}
                                    placeholder="Open Graph title"
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="OG Description">
                                <textarea
                                    value={data.openGraph.ogDescription}
                                    onChange={(e) => updateOg('ogDescription', e.target.value)}
                                    disabled={!canManage}
                                    rows={2}
                                    placeholder="Open Graph description"
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50 resize-y"
                                />
                            </FieldGroup>
                            <FieldGroup label="OG Image URL">
                                <input
                                    type="url"
                                    value={data.openGraph.ogImageUrl}
                                    onChange={(e) => updateOg('ogImageUrl', e.target.value)}
                                    disabled={!canManage}
                                    placeholder="https://..."
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="OG Image Alt">
                                <input
                                    type="text"
                                    value={data.openGraph.ogImageAlt}
                                    onChange={(e) => updateOg('ogImageAlt', e.target.value)}
                                    disabled={!canManage}
                                    placeholder="Descriptive alt text"
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                        </div>

                        <div className="rounded-xl border border-[#E2E6EA] bg-white p-6 space-y-5">
                            <h3 className="text-base font-semibold text-[#2D202C]">Twitter Card</h3>
                            <FieldGroup label="Card Type">
                                <select
                                    value={data.twitter.twitterCard}
                                    onChange={(e) => updateTwitter('twitterCard', e.target.value as UnifiedSeoOverride['twitter']['twitterCard'])}
                                    disabled={!canManage}
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                >
                                    {TWITTER_CARD_TYPES.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </FieldGroup>
                            <FieldGroup label="Twitter Title">
                                <input
                                    type="text"
                                    value={data.twitter.twitterTitle}
                                    onChange={(e) => updateTwitter('twitterTitle', e.target.value)}
                                    disabled={!canManage}
                                    placeholder="Twitter card title"
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="Twitter Description">
                                <textarea
                                    value={data.twitter.twitterDescription}
                                    onChange={(e) => updateTwitter('twitterDescription', e.target.value)}
                                    disabled={!canManage}
                                    rows={2}
                                    placeholder="Twitter card description"
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50 resize-y"
                                />
                            </FieldGroup>
                        </div>
                    </div>
                )}

                {activeTab === 'settings' && (
                    <div className="rounded-xl border border-[#E2E6EA] bg-white p-6 space-y-5">
                        <h3 className="text-base font-semibold text-[#2D202C]">Page Settings</h3>
                        <ToggleField
                            label="Breadcrumbs Enabled"
                            checked={data.breadcrumbsEnabled}
                            onChange={(v) => { setData((prev) => ({ ...prev, breadcrumbsEnabled: v })); setDirty(true); }}
                            disabled={!canManage}
                        />
                        <ToggleField
                            label="Speakable Specification"
                            checked={data.speakableEnabled}
                            onChange={(v) => { setData((prev) => ({ ...prev, speakableEnabled: v })); setDirty(true); }}
                            disabled={!canManage}
                        />
                        <ToggleField
                            label="AMP Enabled"
                            checked={data.ampEnabled}
                            onChange={(v) => { setData((prev) => ({ ...prev, ampEnabled: v })); setDirty(true); }}
                            disabled={!canManage}
                        />
                    </div>
                )}

                {activeTab === 'local' && (
                    <div className="space-y-6">
                        <div className="rounded-xl border border-[#E2E6EA] bg-white p-6 space-y-5">
                            <h3 className="text-base font-semibold text-[#2D202C]">Geographic Meta Tags</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <FieldGroup label="Geo Region">
                                    <input
                                        type="text"
                                        value={data.geographic?.geoRegion ?? ''}
                                        onChange={(e) => updateGeo('geoRegion', e.target.value)}
                                        disabled={!canManage}
                                        placeholder="PL-32"
                                        className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                    />
                                </FieldGroup>
                                <FieldGroup label="Geo Placename">
                                    <input
                                        type="text"
                                        value={data.geographic?.geoPlacename ?? ''}
                                        onChange={(e) => updateGeo('geoPlacename', e.target.value)}
                                        disabled={!canManage}
                                        placeholder="Szczecin"
                                        className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                    />
                                </FieldGroup>
                                <FieldGroup label="Latitude">
                                    <input
                                        type="number"
                                        step="0.000001"
                                        value={data.geographic?.geoLocation?.latitude ?? ''}
                                        onChange={(e) => updateGeoCoords('latitude', parseFloat(e.target.value))}
                                        disabled={!canManage}
                                        placeholder="53.428543"
                                        className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                    />
                                </FieldGroup>
                                <FieldGroup label="Longitude">
                                    <input
                                        type="number"
                                        step="0.000001"
                                        value={data.geographic?.geoLocation?.longitude ?? ''}
                                        onChange={(e) => updateGeoCoords('longitude', parseFloat(e.target.value))}
                                        disabled={!canManage}
                                        placeholder="14.552811"
                                        className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                    />
                                </FieldGroup>
                                <FieldGroup label="Geo Country">
                                    <input
                                        type="text"
                                        value={data.geographic?.geoCountry ?? ''}
                                        onChange={(e) => updateGeo('geoCountry', e.target.value)}
                                        disabled={!canManage}
                                        placeholder="PL"
                                        className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                    />
                                </FieldGroup>
                            </div>
                        </div>

                        <div className="rounded-xl border border-[#E2E6EA] bg-white p-6 space-y-5">
                            <h3 className="text-base font-semibold text-[#2D202C]">Local Business</h3>
                            <FieldGroup label="Business Name">
                                <input
                                    type="text"
                                    value={data.localBusiness?.businessName ?? ''}
                                    onChange={(e) => updateLocalBiz('businessName', e.target.value)}
                                    disabled={!canManage}
                                    placeholder="Art Medical Center"
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="Business Type">
                                <input
                                    type="text"
                                    value={data.localBusiness?.businessType ?? ''}
                                    onChange={(e) => updateLocalBiz('businessType', e.target.value)}
                                    disabled={!canManage}
                                    placeholder="MedicalClinic"
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="Telephone">
                                <input
                                    type="tel"
                                    value={data.localBusiness?.telephone ?? ''}
                                    onChange={(e) => updateLocalBiz('telephone', e.target.value)}
                                    disabled={!canManage}
                                    placeholder="+48..."
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="Email">
                                <input
                                    type="email"
                                    value={data.localBusiness?.email ?? ''}
                                    onChange={(e) => updateLocalBiz('email', e.target.value)}
                                    disabled={!canManage}
                                    placeholder="info@artmedicalcenter.pl"
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="Street Address">
                                <input
                                    type="text"
                                    value={data.localBusiness?.address?.streetAddress ?? ''}
                                    onChange={(e) => updateLocalBizAddress('streetAddress', e.target.value)}
                                    disabled={!canManage}
                                    placeholder="ul. ..."
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <div className="grid grid-cols-3 gap-4">
                                <FieldGroup label="City">
                                    <input
                                        type="text"
                                        value={data.localBusiness?.address?.addressLocality ?? ''}
                                        onChange={(e) => updateLocalBizAddress('addressLocality', e.target.value)}
                                        disabled={!canManage}
                                        placeholder="Szczecin"
                                        className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                    />
                                </FieldGroup>
                                <FieldGroup label="Post Code">
                                    <input
                                        type="text"
                                        value={data.localBusiness?.address?.postalCode ?? ''}
                                        onChange={(e) => updateLocalBizAddress('postalCode', e.target.value)}
                                        disabled={!canManage}
                                        placeholder="70-..."
                                        className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                    />
                                </FieldGroup>
                                <FieldGroup label="Country">
                                    <input
                                        type="text"
                                        value={data.localBusiness?.address?.addressCountry ?? ''}
                                        onChange={(e) => updateLocalBizAddress('addressCountry', e.target.value)}
                                        disabled={!canManage}
                                        placeholder="PL"
                                        className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                    />
                                </FieldGroup>
                            </div>
                            <FieldGroup label="Price Range">
                                <input
                                    type="text"
                                    value={data.localBusiness?.priceRange ?? ''}
                                    onChange={(e) => updateLocalBiz('priceRange', e.target.value)}
                                    disabled={!canManage}
                                    placeholder="$$"
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="Areas Served (comma-separated)">
                                <input
                                    type="text"
                                    value={(data.localBusiness?.areaServed ?? []).join(', ')}
                                    onChange={(e) => updateLocalBiz('areaServed', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
                                    disabled={!canManage}
                                    placeholder="PL, DE, GB, US"
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                        </div>
                    </div>
                )}

                {activeTab === 'schema' && (
                    <div className="rounded-xl border border-[#E2E6EA] bg-white p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-semibold text-[#2D202C]">Linked Schema Entries</h3>
                            <span className="text-xs text-[#5A6A7E]">
                                {data.schemaIds.length} linked
                            </span>
                        </div>
                        {data.schemaIds.length === 0 ? (
                            <p className="text-sm text-[#5A6A7E]">
                                No schema entries linked to this page yet. Use the{' '}
                                <strong>Schema Registry</strong> tab to create and assign schemas.
                            </p>
                        ) : (
                            <ul className="space-y-2">
                                {data.schemaIds.map((id) => (
                                    <li key={id} className="flex items-center justify-between p-3 rounded-lg border border-[#E2E6EA] bg-[#F8FAFD]">
                                        <span className="font-mono text-xs text-[#1D1F26]">{id}</span>
                                        {canManage && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setData((prev) => ({
                                                        ...prev,
                                                        schemaIds: prev.schemaIds.filter((s) => s !== id),
                                                    }));
                                                    setDirty(true);
                                                }}
                                                className="text-xs text-red-500 hover:text-red-700 transition-colors"
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                        <p className="text-xs text-[#5A6A7E] pt-2">
                            To add schemas, go to the <strong>Schema Registry</strong> tab, select this page, and create a schema entry — it will appear here automatically.
                        </p>
                    </div>
                )}

                {activeTab === 'hreflang' && (
                    <div className="rounded-xl border border-[#E2E6EA] bg-white p-6 space-y-5">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-semibold text-[#2D202C]">Hreflang URL Overrides</h3>
                            <span className="text-xs text-[#5A6A7E]">Per-locale canonical URLs</span>
                        </div>
                        <p className="text-xs text-[#5A6A7E]">
                            Override the auto-generated hreflang URLs for this page. Leave blank to use the default locale-prefixed path.
                        </p>
                        {(['pl', 'en', 'de', 'x-default'] as const).map((loc) => (
                            <FieldGroup key={loc} label={loc === 'x-default' ? 'x-default' : loc.toUpperCase()}>
                                <input
                                    type="url"
                                    value={(data.hreflangOverrides as Record<string, string>)[loc] ?? ''}
                                    onChange={(e) => updateHreflang(loc, e.target.value)}
                                    disabled={!canManage}
                                    placeholder={`https://artmedicalcenter.pl${loc === 'pl' ? '' : `/${loc}`}${page.path}`}
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm outline-none transition-colors focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                        ))}
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-[#E2E6EA]">
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleReset}
                        disabled={saving || aiGenerating}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1D1F26] bg-white border border-[#E2E6EA] rounded-lg hover:bg-[#F4F6F8] transition-colors disabled:opacity-50"
                    >
                        <RotateCcw className="w-4 h-4" />
                        Reset
                    </button>
                    {canManage && (
                        <button
                            onClick={() => void handleAiGenerate()}
                            disabled={aiGenerating}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-violet-700 bg-violet-50 border border-violet-200 rounded-lg hover:bg-violet-100 transition-colors disabled:opacity-50"
                            title="Generate SEO metadata with AI"
                        >
                            {aiGenerating ? (
                                <>
                                    <div className="w-4 h-4 animate-spin rounded-full border-2 border-violet-700 border-t-transparent" />
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-4 h-4" />
                                    AI Generate
                                </>
                            )}
                        </button>
                    )}
                    {saveStatus === 'success' && (
                        <span className="flex items-center gap-1 text-xs text-emerald-600">
                            <CheckCircle className="w-3.5 h-3.5" /> Saved
                        </span>
                    )}
                    {saveStatus === 'error' && (
                        <span className="flex items-center gap-1 text-xs text-red-600">
                            <AlertCircle className="w-3.5 h-3.5" /> Error saving
                        </span>
                    )}
                </div>
                <button
                    onClick={handleSave}
                    disabled={!canManage || saving || !dirty}
                    className={cn(
                        'flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50',
                        dirty ? 'bg-[#1D5394] hover:bg-[#174173]' : 'bg-[#1D5394]/60'
                    )}
                >
                    {saving ? (
                        <>
                            <div className="w-4 h-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            Saving...
                        </>
                    ) : (
                        <>
                            <Save className="w-4 h-4" />
                            Save Changes
                        </>
                    )}
                </button>
            </div>

        </div>
    );
}

function FieldGroup({ label, count, target, children }: {
    label: string;
    count?: number;
    target?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-[#1D1F26]">{label}</label>
                {count !== undefined && target && (
                    <span className={cn(
                        'text-xs',
                        count === 0 ? 'text-[#5A6A7E]' :
                        count >= 30 && count <= 160 ? 'text-emerald-600' : 'text-amber-600'
                    )}>
                        {count} / {target}
                    </span>
                )}
            </div>
            {children}
        </div>
    );
}

function ToggleField({ label, checked, onChange, disabled }: {
    label: string;
    checked: boolean;
    onChange: (v: boolean) => void;
    disabled?: boolean;
}) {
    return (
        <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm font-medium text-[#1D1F26]">{label}</span>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={disabled}
                onClick={() => onChange(!checked)}
                className={cn(
                    'relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50',
                    checked ? 'bg-[#1D5394]' : 'bg-[#E2E6EA]'
                )}
            >
                <span className={cn(
                    'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                    checked ? 'translate-x-6' : 'translate-x-1'
                )} />
            </button>
        </label>
    );
}

export type { MetadataTab };
