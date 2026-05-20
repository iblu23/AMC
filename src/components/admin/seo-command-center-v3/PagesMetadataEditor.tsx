/**
 * Pages & Metadata Editor - SEO Command Center v3
 *
 * Full CRUD editor for CMS pages with multilingual content management.
 * Integrated with AI Hugging Face translation module.
 *
 * @component
 * @version 3.0.0
 */

'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
    Globe,
    Plus,
    Search,
    Trash2,
    Edit3,
    Save,
    X,
    Check,
    AlertCircle,
    Loader2,
    Languages,
    Wand2,
    FileText,
    Eye,
    EyeOff,
    Layout,
    ChevronDown,
    ChevronRight,
    Sparkles,
    RefreshCw,
    CheckCircle,
    Square,
    RotateCcw,
} from 'lucide-react';

import { logger } from '@/lib/client-logger';
import type { SupportedLocale } from '@/features/seo/types/seoCommandCenter';
import { adminApi } from '@/services/adminApi';

// Simple cn utility
function cn(...classes: (string | boolean | undefined | null)[]) {
    return classes.filter(Boolean).join(' ');
}

// ============================================================================
// Types
// ============================================================================

interface CmsPage {
    id: number;
    pageKey: string;
    pageType: string;
    parentId: number | null;
    orderIndex: number;
    isPublished: boolean;
    isVisibleInNav: boolean;
    template: string;
    featuredImage: string | null;
    metaTitlePl: string | null;
    metaTitleEn: string | null;
    metaTitleDe: string | null;
    metaDescriptionPl: string | null;
    metaDescriptionEn: string | null;
    metaDescriptionDe: string | null;
    metaKeywordsPl: string | null;
    metaKeywordsEn: string | null;
    metaKeywordsDe: string | null;
    canonicalUrlPl: string | null;
    canonicalUrlEn: string | null;
    canonicalUrlDe: string | null;
    ogTitlePl: string | null;
    ogTitleEn: string | null;
    ogTitleDe: string | null;
    ogDescriptionPl: string | null;
    ogDescriptionEn: string | null;
    ogDescriptionDe: string | null;
    ogImageUrl: string | null;
    breadcrumbsEnabled: boolean;
    speakableEnabled: boolean;
    metaRobots: string;
    noindex: boolean;
    aiTranslatedPl: boolean;
    aiTranslatedEn: boolean;
    aiTranslatedDe: boolean;
    seoScorePl: number | null;
    seoScoreEn: number | null;
    seoScoreDe: number | null;
    createdAt: string;
    updatedAt: string;
    translations: Record<SupportedLocale, PageTranslation | null>;
}

interface PageTranslation {
    id: number;
    pageId: number;
    locale: SupportedLocale;
    pageTitle: string | null;
    pageSubtitle: string | null;
    heroTitle: string | null;
    heroSubtitle: string | null;
    heroCtaText: string | null;
    heroCtaUrl: string | null;
    bodyContent: string | null;
    sidebarContent: string | null;
    footerContent: string | null;
    sections: unknown[];
    faqItems: unknown[];
    ctaTitle: string | null;
    ctaDescription: string | null;
    ctaButtonText: string | null;
    ctaButtonUrl: string | null;
    autoTranslated: boolean;
    humanVerified: boolean;
    translationProvider: string | null;
    translatedAt: string | null;
    linguisticScore: number | null;
    culturalScore: number | null;
    seoScore: number | null;
}

interface PagesMetadataEditorProps {
    userRole?: string | null;
    className?: string;
}

type EditorTab = 'list' | 'edit' | 'create';
type MetadataTab = 'content' | 'seo' | 'social' | 'settings';

const LANGUAGES: { code: SupportedLocale; name: string; flag: string }[] = [
    { code: 'pl', name: 'Polski', flag: '🇵🇱' },
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
];

// ============================================================================
// Main Component
// ============================================================================

export default function PagesMetadataEditor({ userRole, className }: PagesMetadataEditorProps) {
    const [activeTab, setActiveTab] = useState<EditorTab>('list');
    const [selectedPage, setSelectedPage] = useState<CmsPage | null>(null);
    const [selectedLocale, setSelectedLocale] = useState<SupportedLocale>('pl');
    const [pages, setPages] = useState<CmsPage[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // Translation states
    const [translating, setTranslating] = useState(false);
    const [activeStageId, setActiveStageId] = useState<string | null>(null);
    const [stageStatuses, setStageStatuses] = useState<Record<string, 'pending' | 'active' | 'done' | 'failed' | 'cancelled'>>({});
    const translateAbortRef = useRef<AbortController | null>(null);

    const canManage = userRole === 'superadmin' || userRole === 'admin';

    // Fetch pages on mount
    useEffect(() => {
        void fetchPages();
    }, []);

    const fetchPages = async () => {
        setLoading(true);
        try {
            const response = await adminApi.getPages();
            if (response.success && response.data) {
                setPages(response.data.pages || []);
            }
        } catch (err) {
            logger.error('Failed to fetch pages', { error: err });
            setError('Failed to load pages');
        } finally {
            setLoading(false);
        }
    };

    // Filtered pages
    const filteredPages = useMemo(() => {
        if (!searchQuery) return pages;
        const q = searchQuery.toLowerCase();
        return pages.filter(
            (p) =>
                p.pageKey.toLowerCase().includes(q) ||
                p.metaTitlePl?.toLowerCase().includes(q) ||
                p.metaTitleEn?.toLowerCase().includes(q) ||
                p.metaTitleDe?.toLowerCase().includes(q)
        );
    }, [pages, searchQuery]);

    // Handle create page
    const handleCreatePage = async (data: Partial<CmsPage>) => {
        if (!canManage) return;

        setSaving(true);
        setError(null);
        try {
            const response = await adminApi.createPage({
                pageKey: data.pageKey!,
                pageType: data.pageType || 'content',
                isPublished: data.isPublished || false,
            });

            if (response.success && response.data) {
                setSuccess('Page created successfully');
                setTimeout(() => setSuccess(null), 3000);
                await fetchPages();
                setActiveTab('list');
            } else {
                setError(response.error || 'Failed to create page');
            }
        } catch (err) {
            logger.error('Failed to create page', { error: err });
            setError('Failed to create page');
        } finally {
            setSaving(false);
        }
    };

    // Handle update page
    const handleUpdatePage = async (id: number, data: Partial<CmsPage>) => {
        if (!canManage) return;

        setSaving(true);
        setError(null);
        try {
            const response = await adminApi.updatePage(id, {
                metaTitlePl: data.metaTitlePl,
                metaTitleEn: data.metaTitleEn,
                metaTitleDe: data.metaTitleDe,
                metaDescriptionPl: data.metaDescriptionPl,
                metaDescriptionEn: data.metaDescriptionEn,
                metaDescriptionDe: data.metaDescriptionDe,
                metaKeywordsPl: data.metaKeywordsPl,
                metaKeywordsEn: data.metaKeywordsEn,
                metaKeywordsDe: data.metaKeywordsDe,
                ogTitlePl: data.ogTitlePl,
                ogTitleEn: data.ogTitleEn,
                ogTitleDe: data.ogTitleDe,
                ogDescriptionPl: data.ogDescriptionPl,
                ogDescriptionEn: data.ogDescriptionEn,
                ogDescriptionDe: data.ogDescriptionDe,
                ogImageUrl: data.ogImageUrl,
                featuredImage: data.featuredImage,
                isPublished: data.isPublished,
                breadcrumbsEnabled: data.breadcrumbsEnabled,
                noindex: data.noindex,
            });

            if (response.success && response.data) {
                setSuccess('Page updated successfully');
                setTimeout(() => setSuccess(null), 3000);
                await fetchPages();
            } else {
                setError(response.error || 'Failed to update page');
            }
        } catch (err) {
            logger.error('Failed to update page', { error: err });
            setError('Failed to update page');
        } finally {
            setSaving(false);
        }
    };

    // Handle delete page
    const handleDeletePage = async (id: number) => {
        if (!canManage) return;
        if (!confirm('Are you sure you want to delete this page? This action cannot be undone.')) {
            return;
        }

        setLoading(true);
        try {
            const response = await adminApi.deletePage(id);
            if (response.success) {
                setSuccess('Page deleted successfully');
                setTimeout(() => setSuccess(null), 3000);
                await fetchPages();
            } else {
                setError(response.error || 'Failed to delete page');
            }
        } catch (err) {
            logger.error('Failed to delete page', { error: err });
            setError('Failed to delete page');
        } finally {
            setLoading(false);
        }
    };

    // Handle save content
    const handleSaveContent = async (
        pageId: number,
        locale: SupportedLocale,
        content: Partial<PageTranslation>
    ) => {
        if (!canManage) return;

        setSaving(true);
        try {
            const response = await adminApi.updateContent(pageId, locale, {
                pageTitle: content.pageTitle,
                pageSubtitle: content.pageSubtitle,
                heroTitle: content.heroTitle,
                heroSubtitle: content.heroSubtitle,
                heroCtaText: content.heroCtaText,
                heroCtaUrl: content.heroCtaUrl,
                bodyContent: content.bodyContent,
                sidebarContent: content.sidebarContent,
                footerContent: content.footerContent,
                ctaTitle: content.ctaTitle,
                ctaDescription: content.ctaDescription,
                ctaButtonText: content.ctaButtonText,
                ctaButtonUrl: content.ctaButtonUrl,
            });

            if (response.success) {
                setSuccess('Content saved successfully');
                setTimeout(() => setSuccess(null), 3000);
                await fetchPages();
            } else {
                setError(response.error || 'Failed to save content');
            }
        } catch (err) {
            logger.error('Failed to save content', { error: err });
            setError('Failed to save content');
        } finally {
            setSaving(false);
        }
    };

    // AI Translation handler
    const handleAutoTranslate = async (page: CmsPage, sourceLocale: SupportedLocale) => {
        if (!canManage) return;
        if (!page.translations[sourceLocale]) {
            alert('No source content to translate');
            return;
        }

        const targetLangs = LANGUAGES.filter((l) => l.code !== sourceLocale).map((l) => l.code);
        if (targetLangs.length === 0) return;

        // Cancel any prior in-flight translate
        translateAbortRef.current?.abort();
        const controller = new AbortController();
        translateAbortRef.current = controller;

        // Setup stages
        const stages = targetLangs.map((locale) => ({
            id: `${locale}-content`,
            targetLang: locale,
            label: `${LANGUAGES.find((l) => l.code === locale)?.flag} ${LANGUAGES.find((l) => l.code === locale)?.name} — content`,
        }));

        const initialStatuses: Record<string, typeof stageStatuses[string]> = {};
        for (const stage of stages) initialStatuses[stage.id] = 'pending';
        setStageStatuses(initialStatuses);
        setTranslating(true);

        const sourceTranslation = page.translations[sourceLocale];
        const fieldsToTranslate: Record<string, string> = {};

        if (sourceTranslation?.pageTitle) fieldsToTranslate.pageTitle = sourceTranslation.pageTitle;
        if (sourceTranslation?.pageSubtitle) fieldsToTranslate.pageSubtitle = sourceTranslation.pageSubtitle;
        if (sourceTranslation?.heroTitle) fieldsToTranslate.heroTitle = sourceTranslation.heroTitle;
        if (sourceTranslation?.heroSubtitle) fieldsToTranslate.heroSubtitle = sourceTranslation.heroSubtitle;
        if (sourceTranslation?.bodyContent) fieldsToTranslate.bodyContent = sourceTranslation.bodyContent;
        if (sourceTranslation?.ctaTitle) fieldsToTranslate.ctaTitle = sourceTranslation.ctaTitle;
        if (sourceTranslation?.ctaDescription) fieldsToTranslate.ctaDescription = sourceTranslation.ctaDescription;
        if (sourceTranslation?.ctaButtonText) fieldsToTranslate.ctaButtonText = sourceTranslation.ctaButtonText;

        if (Object.keys(fieldsToTranslate).length === 0) {
            alert('No content to translate');
            setTranslating(false);
            return;
        }

        // Process each target language
        for (const stage of stages) {
            if (controller.signal.aborted) break;

            setActiveStageId(stage.id);
            setStageStatuses((prev) => ({ ...prev, [stage.id]: 'active' }));

            try {
                const response = await adminApi.autoTranslate(
                    page.id,
                    sourceLocale,
                    stage.targetLang as SupportedLocale,
                    fieldsToTranslate,
                    { signal: controller.signal }
                );

                if (response.success && response.data) {
                    // Apply the translation
                    await adminApi.applyAiTranslation(page.id, stage.targetLang as SupportedLocale, {
                        translations: response.data.translatedFields,
                        provider: response.data.provider,
                        confidence: response.data.confidence,
                        linguisticScore: response.data.linguisticScore,
                        culturalScore: response.data.culturalScore,
                        sourceLocale,
                    });

                    setStageStatuses((prev) => ({ ...prev, [stage.id]: 'done' }));
                } else {
                    setStageStatuses((prev) => ({ ...prev, [stage.id]: 'failed' }));
                }
            } catch (err) {
                if (err instanceof DOMException && err.name === 'AbortError') {
                    setStageStatuses((prev) => ({ ...prev, [stage.id]: 'cancelled' }));
                } else {
                    setStageStatuses((prev) => ({ ...prev, [stage.id]: 'failed' }));
                }
            }
        }

        setActiveStageId(null);
        setTranslating(false);
        translateAbortRef.current = null;

        // Refresh pages to show updated translations
        await fetchPages();
    };

    const handleStopTranslation = useCallback(() => {
        if (!translateAbortRef.current) return;
        translateAbortRef.current.abort();
    }, []);

    // Render list view
    if (activeTab === 'list') {
        return (
            <div className={cn('space-y-6', className)}>
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-semibold text-[#2D202C]">Pages & Metadata</h2>
                        <p className="text-sm text-[#5A6A7E]">Manage CMS pages with multilingual content</p>
                    </div>
                    {canManage && (
                        <button
                            onClick={() => setActiveTab('create')}
                            className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174173] transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            Create Page
                        </button>
                    )}
                </div>

                {/* Alerts */}
                {error && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                        <AlertCircle className="w-4 h-4" />
                        <span>{error}</span>
                    </div>
                )}
                {success && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                        <CheckCircle className="w-4 h-4" />
                        <span>{success}</span>
                    </div>
                )}

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5A6A7E]" />
                    <input
                        type="text"
                        placeholder="Search pages..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none"
                    />
                </div>

                {/* Pages List */}
                {loading ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-20 bg-[#E2E6EA] rounded-lg animate-pulse" />
                        ))}
                    </div>
                ) : filteredPages.length === 0 ? (
                    <div className="text-center py-12 text-[#5A6A7E]">
                        <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No pages found</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {filteredPages.map((page) => (
                            <PageListItem
                                key={page.id}
                                page={page}
                                onEdit={() => {
                                    setSelectedPage(page);
                                    setActiveTab('edit');
                                }}
                                onDelete={() => handleDeletePage(page.id)}
                                canManage={canManage}
                            />
                        ))}
                    </div>
                )}
            </div>
        );
    }

    // Render create view
    if (activeTab === 'create') {
        return (
            <CreatePageForm
                onSubmit={handleCreatePage}
                onCancel={() => setActiveTab('list')}
                saving={saving}
            />
        );
    }

    // Render edit view
    if (activeTab === 'edit' && selectedPage) {
        return (
            <EditPageForm
                page={selectedPage}
                selectedLocale={selectedLocale}
                onLocaleChange={setSelectedLocale}
                onUpdate={handleUpdatePage}
                onSaveContent={handleSaveContent}
                onAutoTranslate={() => handleAutoTranslate(selectedPage, selectedLocale)}
                onBack={() => {
                    setSelectedPage(null);
                    setActiveTab('list');
                }}
                canManage={canManage}
                saving={saving}
                translating={translating}
                stageStatuses={stageStatuses}
                activeStageId={activeStageId}
                onStopTranslation={handleStopTranslation}
            />
        );
    }

    return null;
}

// ============================================================================
// Sub-components
// ============================================================================

function PageListItem({
    page,
    onEdit,
    onDelete,
    canManage,
}: {
    page: CmsPage;
    onEdit: () => void;
    onDelete: () => void;
    canManage: boolean;
}) {
    return (
        <div className="flex items-center gap-4 p-4 rounded-lg border border-[#E2E6EA] bg-white hover:border-[#1D5394]/30 transition-colors">
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <span className="font-medium text-[#2D202C] truncate">
                        {page.metaTitlePl || page.pageKey}
                    </span>
                    {page.isPublished ? (
                        <span className="flex items-center gap-1 text-xs text-emerald-600">
                            <Eye className="w-3 h-3" /> Published
                        </span>
                    ) : (
                        <span className="flex items-center gap-1 text-xs text-amber-600">
                            <EyeOff className="w-3 h-3" /> Draft
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-3 text-xs text-[#5A6A7E] mt-1">
                    <span className="font-mono">{page.pageKey}</span>
                    <span>•</span>
                    <span>{page.pageType}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                        <Languages className="w-3 h-3" />
                        {['pl', 'en', 'de'].filter((l) => page.translations[l as SupportedLocale]?.pageTitle).length} / 3
                    </span>
                    {page.aiTranslatedPl && (
                        <span className="flex items-center gap-1 text-violet-600">
                            <Sparkles className="w-3 h-3" /> AI
                        </span>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2">
                <button
                    onClick={onEdit}
                    className="p-2 text-[#5A6A7E] hover:text-[#1D5394] hover:bg-[#1D5394]/10 rounded-lg transition-colors"
                >
                    <Edit3 className="w-4 h-4" />
                </button>
                {canManage && (
                    <button
                        onClick={onDelete}
                        className="p-2 text-[#5A6A7E] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    );
}

function CreatePageForm({
    onSubmit,
    onCancel,
    saving,
}: {
    onSubmit: (data: Partial<CmsPage>) => void;
    onCancel: () => void;
    saving: boolean;
}) {
    const [pageKey, setPageKey] = useState('');
    const [pageType, setPageType] = useState('content');
    const [isPublished, setIsPublished] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setValidationError(null);

        if (!pageKey) {
            setValidationError('Page key is required');
            return;
        }

        if (!/^[a-z0-9-]+$/.test(pageKey)) {
            setValidationError('Page key must contain only lowercase letters, numbers, and hyphens');
            return;
        }

        onSubmit({ pageKey, pageType, isPublished });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2">
                <button onClick={onCancel} className="p-2 hover:bg-[#F4F6F8] rounded-lg transition-colors">
                    <ChevronRight className="w-5 h-5 rotate-180" />
                </button>
                <h2 className="text-xl font-semibold text-[#2D202C]">Create New Page</h2>
            </div>

            {validationError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>{validationError}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-[#2D202C] mb-1">
                        Page Key <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={pageKey}
                        onChange={(e) => setPageKey(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                        placeholder="e.g., about-us, services-detail"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none"
                    />
                    <p className="text-xs text-[#5A6A7E] mt-1">
                        Used in URLs. Only lowercase letters, numbers, and hyphens.
                    </p>
                </div>

                <div>
                    <label className="block text-sm font-medium text-[#2D202C] mb-1">Page Type</label>
                    <select
                        value={pageType}
                        onChange={(e) => setPageType(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none"
                    >
                        <option value="content">Content Page</option>
                        <option value="landing">Landing Page</option>
                        <option value="service">Service Page</option>
                        <option value="location">Location Page</option>
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id="isPublished"
                        checked={isPublished}
                        onChange={(e) => setIsPublished(e.target.checked)}
                        className="rounded border-[#E2E6EA]"
                    />
                    <label htmlFor="isPublished" className="text-sm text-[#2D202C]">
                        Publish immediately
                    </label>
                </div>

                <div className="flex items-center gap-3 pt-4">
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174173] disabled:opacity-50 transition-colors"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        Create Page
                    </button>
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 text-[#5A6A7E] hover:text-[#2D202C] transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}

function EditPageForm({
    page,
    selectedLocale,
    onLocaleChange,
    onUpdate,
    onSaveContent,
    onAutoTranslate,
    onBack,
    canManage,
    saving,
    translating,
    stageStatuses,
    activeStageId,
    onStopTranslation,
}: {
    page: CmsPage;
    selectedLocale: SupportedLocale;
    onLocaleChange: (locale: SupportedLocale) => void;
    onUpdate: (id: number, data: Partial<CmsPage>) => void;
    onSaveContent: (pageId: number, locale: SupportedLocale, content: Partial<PageTranslation>) => void;
    onAutoTranslate: () => void;
    onBack: () => void;
    canManage: boolean;
    saving: boolean;
    translating: boolean;
    stageStatuses: Record<string, 'pending' | 'active' | 'done' | 'failed' | 'cancelled'>;
    activeStageId: string | null;
    onStopTranslation: () => void;
}) {
    const [activeTab, setActiveTab] = useState<MetadataTab>('content');
    const [dirty, setDirty] = useState(false);
    const [contentValues, setContentValues] = useState<Partial<PageTranslation>>({});
    const [metaValues, setMetaValues] = useState<Partial<CmsPage>>({});

    const translation = page.translations[selectedLocale];

    // Load values when locale changes
    useEffect(() => {
        setContentValues({
            pageTitle: translation?.pageTitle || '',
            pageSubtitle: translation?.pageSubtitle || '',
            heroTitle: translation?.heroTitle || '',
            heroSubtitle: translation?.heroSubtitle || '',
            heroCtaText: translation?.heroCtaText || '',
            heroCtaUrl: translation?.heroCtaUrl || '',
            bodyContent: translation?.bodyContent || '',
            ctaTitle: translation?.ctaTitle || '',
            ctaDescription: translation?.ctaDescription || '',
            ctaButtonText: translation?.ctaButtonText || '',
            ctaButtonUrl: translation?.ctaButtonUrl || '',
        });
        setMetaValues({
            metaTitlePl: page.metaTitlePl,
            metaTitleEn: page.metaTitleEn,
            metaTitleDe: page.metaTitleDe,
            metaDescriptionPl: page.metaDescriptionPl,
            metaDescriptionEn: page.metaDescriptionEn,
            metaDescriptionDe: page.metaDescriptionDe,
            ogTitlePl: page.ogTitlePl,
            ogTitleEn: page.ogTitleEn,
            ogTitleDe: page.ogTitleDe,
            ogDescriptionPl: page.ogDescriptionPl,
            ogDescriptionEn: page.ogDescriptionEn,
            ogDescriptionDe: page.ogDescriptionDe,
            featuredImage: page.featuredImage,
            isPublished: page.isPublished,
            breadcrumbsEnabled: page.breadcrumbsEnabled,
            noindex: page.noindex,
        });
        setDirty(false);
    }, [page, selectedLocale, translation]);

    const handleContentChange = (field: keyof PageTranslation, value: string) => {
        setContentValues((prev) => ({ ...prev, [field]: value }));
        setDirty(true);
    };

    const handleMetaChange = (field: keyof CmsPage, value: string | boolean) => {
        setMetaValues((prev) => ({ ...prev, [field]: value }));
        setDirty(true);
    };

    const handleSave = () => {
        if (activeTab === 'content') {
            onSaveContent(page.id, selectedLocale, contentValues);
        } else {
            onUpdate(page.id, metaValues);
        }
        setDirty(false);
    };

    // Translation progress
    const completedStages = Object.values(stageStatuses).filter((s) => s === 'done').length;
    const totalStages = Object.keys(stageStatuses).length;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <button onClick={onBack} className="p-2 hover:bg-[#F4F6F8] rounded-lg transition-colors">
                        <ChevronRight className="w-5 h-5 rotate-180" />
                    </button>
                    <div>
                        <h2 className="text-xl font-semibold text-[#2D202C]">
                            {page.metaTitlePl || page.pageKey}
                        </h2>
                        <p className="text-xs text-[#5A6A7E] font-mono">{page.pageKey}</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Locale selector */}
                    <div className="flex items-center gap-1 p-1 bg-[#F4F6F8] rounded-lg">
                        {LANGUAGES.map((lang) => (
                            <button
                                key={lang.code}
                                onClick={() => onLocaleChange(lang.code)}
                                className={cn(
                                    'px-3 py-1.5 text-sm font-medium rounded-md transition-colors',
                                    selectedLocale === lang.code
                                        ? 'bg-white text-[#1D5394] shadow-sm'
                                        : 'text-[#5A6A7E] hover:text-[#2D202C]'
                                )}
                            >
                                {lang.flag} {lang.code.toUpperCase()}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* AI Translation Status */}
            {translating && (
                <div className="p-4 rounded-lg bg-violet-50 border border-violet-200">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
                            <span className="text-sm font-medium text-violet-900">
                                AI Translation in Progress
                            </span>
                        </div>
                        <button
                            onClick={onStopTranslation}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
                        >
                            <Square className="w-3 h-3" />
                            Stop
                        </button>
                    </div>
                    {totalStages > 0 && (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs text-violet-700">
                                <span>Progress</span>
                                <span>
                                    {completedStages}/{totalStages} languages
                                </span>
                            </div>
                            <div className="h-2 bg-violet-200 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-violet-600 rounded-full transition-all"
                                    style={{ width: `${(completedStages / totalStages) * 100}%` }}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Tab Navigation */}
            <div className="flex gap-1 p-1 bg-[#F4F6F8] rounded-lg">
                {[
                    { id: 'content' as const, label: 'Content', icon: FileText },
                    { id: 'seo' as const, label: 'SEO Metadata', icon: Globe },
                    { id: 'social' as const, label: 'Social', icon: Layout },
                    { id: 'settings' as const, label: 'Settings', icon: Edit3 },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                            'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors',
                            activeTab === tab.id
                                ? 'bg-white text-[#1D5394] shadow-sm'
                                : 'text-[#5A6A7E] hover:text-[#2D202C]'
                        )}
                    >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Content Tab */}
            {activeTab === 'content' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[#2D202C]">
                            Content — {LANGUAGES.find((l) => l.code === selectedLocale)?.name}
                        </h3>
                        {translation?.autoTranslated && !translation?.humanVerified && (
                            <span className="flex items-center gap-1 text-xs text-violet-600 bg-violet-50 px-2 py-1 rounded">
                                <Sparkles className="w-3 h-3" /> AI Translated (Unverified)
                            </span>
                        )}
                    </div>

                    <FieldGroup label="Page Title">
                        <input
                            type="text"
                            value={contentValues.pageTitle || ''}
                            onChange={(e) => handleContentChange('pageTitle', e.target.value)}
                            disabled={!canManage}
                            className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                        />
                    </FieldGroup>

                    <FieldGroup label="Page Subtitle">
                        <input
                            type="text"
                            value={contentValues.pageSubtitle || ''}
                            onChange={(e) => handleContentChange('pageSubtitle', e.target.value)}
                            disabled={!canManage}
                            className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                        />
                    </FieldGroup>

                    <FieldGroup label="Hero Title">
                        <input
                            type="text"
                            value={contentValues.heroTitle || ''}
                            onChange={(e) => handleContentChange('heroTitle', e.target.value)}
                            disabled={!canManage}
                            className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                        />
                    </FieldGroup>

                    <FieldGroup label="Hero Subtitle">
                        <input
                            type="text"
                            value={contentValues.heroSubtitle || ''}
                            onChange={(e) => handleContentChange('heroSubtitle', e.target.value)}
                            disabled={!canManage}
                            className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                        />
                    </FieldGroup>

                    <FieldGroup label="Body Content">
                        <textarea
                            value={contentValues.bodyContent || ''}
                            onChange={(e) => handleContentChange('bodyContent', e.target.value)}
                            disabled={!canManage}
                            rows={10}
                            className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50 resize-y"
                        />
                    </FieldGroup>

                    <div className="grid grid-cols-2 gap-4">
                        <FieldGroup label="CTA Title">
                            <input
                                type="text"
                                value={contentValues.ctaTitle || ''}
                                onChange={(e) => handleContentChange('ctaTitle', e.target.value)}
                                disabled={!canManage}
                                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                            />
                        </FieldGroup>
                        <FieldGroup label="CTA Button Text">
                            <input
                                type="text"
                                value={contentValues.ctaButtonText || ''}
                                onChange={(e) => handleContentChange('ctaButtonText', e.target.value)}
                                disabled={!canManage}
                                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                            />
                        </FieldGroup>
                    </div>

                    {/* AI Translation Button */}
                    {canManage && (
                        <div className="flex items-center gap-3 pt-4 border-t border-[#E2E6EA]">
                            <button
                                onClick={onAutoTranslate}
                                disabled={translating || !contentValues.pageTitle}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-violet-700 bg-violet-50 border border-violet-200 rounded-lg hover:bg-violet-100 disabled:opacity-50 transition-colors"
                            >
                                {translating ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Wand2 className="w-4 h-4" />
                                )}
                                Auto-translate to {LANGUAGES.filter((l) => l.code !== selectedLocale).map((l) => l.code.toUpperCase()).join(', ')}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* SEO Tab */}
            {activeTab === 'seo' && (
                <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-[#2D202C]">
                        SEO Metadata — {LANGUAGES.find((l) => l.code === selectedLocale)?.name}
                    </h3>

                    {selectedLocale === 'pl' && (
                        <>
                            <FieldGroup label="Meta Title PL" count={metaValues.metaTitlePl?.length || 0} target="30-60 chars">
                                <input
                                    type="text"
                                    value={metaValues.metaTitlePl || ''}
                                    onChange={(e) => handleMetaChange('metaTitlePl', e.target.value)}
                                    disabled={!canManage}
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="Meta Description PL" count={metaValues.metaDescriptionPl?.length || 0} target="120-160 chars">
                                <textarea
                                    value={metaValues.metaDescriptionPl || ''}
                                    onChange={(e) => handleMetaChange('metaDescriptionPl', e.target.value)}
                                    disabled={!canManage}
                                    rows={3}
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50 resize-y"
                                />
                            </FieldGroup>
                        </>
                    )}

                    {selectedLocale === 'en' && (
                        <>
                            <FieldGroup label="Meta Title EN" count={metaValues.metaTitleEn?.length || 0} target="30-60 chars">
                                <input
                                    type="text"
                                    value={metaValues.metaTitleEn || ''}
                                    onChange={(e) => handleMetaChange('metaTitleEn', e.target.value)}
                                    disabled={!canManage}
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="Meta Description EN" count={metaValues.metaDescriptionEn?.length || 0} target="120-160 chars">
                                <textarea
                                    value={metaValues.metaDescriptionEn || ''}
                                    onChange={(e) => handleMetaChange('metaDescriptionEn', e.target.value)}
                                    disabled={!canManage}
                                    rows={3}
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50 resize-y"
                                />
                            </FieldGroup>
                        </>
                    )}

                    {selectedLocale === 'de' && (
                        <>
                            <FieldGroup label="Meta Title DE" count={metaValues.metaTitleDe?.length || 0} target="30-60 chars">
                                <input
                                    type="text"
                                    value={metaValues.metaTitleDe || ''}
                                    onChange={(e) => handleMetaChange('metaTitleDe', e.target.value)}
                                    disabled={!canManage}
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                                />
                            </FieldGroup>
                            <FieldGroup label="Meta Description DE" count={metaValues.metaDescriptionDe?.length || 0} target="120-160 chars">
                                <textarea
                                    value={metaValues.metaDescriptionDe || ''}
                                    onChange={(e) => handleMetaChange('metaDescriptionDe', e.target.value)}
                                    disabled={!canManage}
                                    rows={3}
                                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50 resize-y"
                                />
                            </FieldGroup>
                        </>
                    )}
                </div>
            )}

            {/* Social Tab */}
            {activeTab === 'social' && (
                <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-[#2D202C]">Social Sharing</h3>

                    <FieldGroup label="OG Image URL">
                        <input
                            type="url"
                            value={metaValues.featuredImage || ''}
                            onChange={(e) => handleMetaChange('featuredImage', e.target.value)}
                            disabled={!canManage}
                            placeholder="https://..."
                            className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 disabled:opacity-50"
                        />
                    </FieldGroup>
                </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
                <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-[#2D202C]">Page Settings</h3>

                    <ToggleField
                        label="Published"
                        checked={metaValues.isPublished || false}
                        onChange={(v) => handleMetaChange('isPublished', v)}
                        disabled={!canManage}
                    />

                    <ToggleField
                        label="Enable Breadcrumbs"
                        checked={metaValues.breadcrumbsEnabled !== false}
                        onChange={(v) => handleMetaChange('breadcrumbsEnabled', v)}
                        disabled={!canManage}
                    />

                    <ToggleField
                        label="No Index"
                        description="Prevent search engines from indexing this page"
                        checked={metaValues.noindex || false}
                        onChange={(v) => handleMetaChange('noindex', v)}
                        disabled={!canManage}
                    />
                </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-[#E2E6EA]">
                <div className="flex items-center gap-2">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1D1F26] bg-white border border-[#E2E6EA] rounded-lg hover:bg-[#F4F6F8] transition-colors"
                    >
                        <RotateCcw className="w-4 h-4" />
                        Back
                    </button>
                </div>
                <button
                    onClick={handleSave}
                    disabled={!canManage || saving || !dirty}
                    className={cn(
                        'flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50',
                        dirty ? 'bg-[#1D5394] hover:bg-[#174173]' : 'bg-[#1D5394]/60'
                    )}
                >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                </button>
            </div>
        </div>
    );
}

// ============================================================================
// Helper Components
// ============================================================================

function FieldGroup({
    label,
    children,
    count,
    target,
}: {
    label: string;
    children: React.ReactNode;
    count?: number;
    target?: string;
}) {
    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-[#2D202C]">{label}</label>
                {target && (
                    <span className={cn('text-xs', count && count > 0 ? 'text-[#5A6A7E]' : 'text-transparent')}>
                        {count} chars · Target: {target}
                    </span>
                )}
            </div>
            {children}
        </div>
    );
}

function ToggleField({
    label,
    description,
    checked,
    onChange,
    disabled,
}: {
    label: string;
    description?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    disabled?: boolean;
}) {
    return (
        <label className={cn('flex items-start gap-3 cursor-pointer', disabled && 'cursor-not-allowed opacity-50')}>
            <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                disabled={disabled}
                className="mt-0.5 rounded border-[#E2E6EA]"
            />
            <div>
                <div className="text-sm font-medium text-[#2D202C]">{label}</div>
                {description && <div className="text-xs text-[#5A6A7E]">{description}</div>}
            </div>
        </label>
    );
}
